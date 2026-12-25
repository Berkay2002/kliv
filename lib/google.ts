import { createHmac, createSign, randomUUID } from 'node:crypto'
import { twoYearsAhead } from './activity-dates'
import { siteUrl } from './site'

/**
 * The few Google Calendar calls the site needs, over plain fetch.
 * GOOGLE_API_BASE points the tests and local work at a stand-in; leave it unset in production.
 */
const API_BASE = process.env.GOOGLE_API_BASE || 'https://www.googleapis.com'
const TOKEN_URL = process.env.GOOGLE_API_BASE ? `${process.env.GOOGLE_API_BASE}/token` : 'https://oauth2.googleapis.com/token'
const TIMEOUT_MS = 8000
/** Shorter, because someone waits for a page, and Next.js tries twice before it shows the error page. */
const PAGE_TIMEOUT_MS = 4000

/** A whole day has `date`, a fixed time has `dateTime`. When an event is changed, null removes the other one. */
interface EventTime {
  date?: string | null
  dateTime?: string | null
  timeZone?: string
}

/** The parts of a Google Calendar event that the site reads or writes. */
export interface CalendarEvent {
  id: string
  status?: string
  summary?: string
  description?: string
  location?: string
  created?: string
  start?: EventTime
  end?: EventTime
}

/** Each day of a weekly event has its own id, `<series>_20270301T163000Z`. This gives the id they share. */
export const seriesId = (id: string) => id.replace(/_\d{8}(T\d{6}Z)?$/, '')

/** `status` is the HTTP status from Google, or 0 when our own settings are missing. */
export class CalendarError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message)
    this.name = 'CalendarError'
  }
}

function setting(name: string): string {
  const value = process.env[name]
  if (!value) throw new CalendarError(0, `${name} is not configured`)
  return value
}

const eventsUrl = (path = '') =>
  `${API_BASE}/calendar/v3/calendars/${encodeURIComponent(setting('GOOGLE_CALENDAR_ID'))}/events${path}`

/** Every call to Google. The errors of fetch can hold the address, a key or a token, and end up in the log, so only their kind goes on. */
async function call<T>(url: string, init: RequestInit, timeout = TIMEOUT_MS): Promise<T> {
  const signal = AbortSignal.timeout(timeout)
  // Next.js drops the signal when it refreshes old data, and would then wait five minutes. So the wait itself has a limit too.
  const tooLate = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
  const read = async () => {
    const response = await fetch(url, { ...init, signal })
    if (!response.ok) throw new CalendarError(response.status, `Google answered ${response.status}`)
    return response.status === 204 ? (undefined as T) : ((await response.json()) as T)
  }
  try {
    return await Promise.race([read(), tooLate])
  } catch (error) {
    if (error instanceof CalendarError) throw error
    throw new Error(`No answer from Google that can be read: ${error instanceof Error ? error.name : 'unknown error'}`)
  }
}

/** A page of the list holds 250 dates, which Next.js can still keep. shortcut: dates after the first 2500 are left out, raise it if the club ever gets there. */
const MAX_PAGES = 10

/** Reads the list page by page. */
async function allPages(query: Record<string, string>, read: (url: string) => Promise<{ items?: CalendarEvent[]; nextPageToken?: string }>): Promise<CalendarEvent[]> {
  const params = new URLSearchParams({ ...query, timeMax: `${twoYearsAhead()}T00:00:00Z`, singleEvents: 'true', orderBy: 'startTime', maxResults: '250' })
  const events: CalendarEvent[] = []
  for (let page = 0; page < MAX_PAGES; page++) {
    const { items = [], nextPageToken } = await read(`${eventsUrl()}?${params}`)
    events.push(...items)
    if (!nextPageToken) break
    params.set('pageToken', nextPageToken)
  }
  return events
}

/** Upcoming events with the public API key. Cached for five minutes, or until revalidateTag('activities'). */
export async function listPublicEvents(): Promise<CalendarEvent[]> {
  // Whole minutes would still defeat the cache, so ask from the start of the day and filter afterwards.
  return allPages({ timeMin: `${new Date().toISOString().slice(0, 10)}T00:00:00Z` }, url => call(url, {
    // Not in the address, which Next.js writes to the log when it can't keep an answer.
    headers: { 'X-Goog-Api-Key': setting('GOOGLE_CALENDAR_API_KEY') },
    next: { revalidate: 300, tags: ['activities'] },
  }, PAGE_TIMEOUT_MS))
}

/** Signs in as the service account, which may also change the calendar. */
async function accessToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
    iss: setting('GOOGLE_SERVICE_ACCOUNT_EMAIL'),
    scope: 'https://www.googleapis.com/auth/calendar',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 600,
  })}`
  const key = setting('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY').replace(/\\n/g, '\n')
  const { access_token } = await call<{ access_token: string }>(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(key, 'base64url')}`,
    }),
    cache: 'no-store',
  })
  return access_token
}

async function asServiceAccount<T>(method: string, url: string, body?: object): Promise<T> {
  return call<T>(url, {
    method,
    headers: { authorization: `Bearer ${await accessToken()}`, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
    cache: 'no-store',
  })
}

/** Upcoming events straight from the calendar, for the administrator and the webhook. */
export const listEvents = () => allPages({ timeMin: new Date().toISOString() }, url => asServiceAccount('GET', url))

/** The browser has chosen the id. If an earlier try got through after all, that event is changed instead, so there are never two. */
export async function createEvent({ id, ...event }: CalendarEvent): Promise<CalendarEvent> {
  try {
    return await asServiceAccount<CalendarEvent>('POST', eventsUrl(), { id, ...event })
  } catch (error) {
    if (!(error instanceof CalendarError && error.status === 409)) throw error
    // `confirmed`, because a removed event keeps its id and would stay removed.
    return updateEvent(id, { ...event, status: 'confirmed' })
  }
}

/** Changes the given fields and leaves the rest of the event, such as attendees and reminders, alone. */
export const updateEvent = (id: string, event: Omit<CalendarEvent, 'id'>) =>
  asServiceAccount<CalendarEvent>('PATCH', eventsUrl(`/${encodeURIComponent(id)}`), event)

export const deleteEvent = (id: string) => asServiceAccount<void>('DELETE', eventsUrl(`/${encodeURIComponent(id)}`))

/**
 * Google repeats this token in every webhook call, which proves that the call belongs to a watch we
 * registered. It is derived from the service account key, so there is no extra secret to configure.
 */
export function calendarWebhookToken(): string | undefined {
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
  return key && createHmac('sha256', key).update('google-calendar-webhook').digest('hex')
}

/** Asks Google to call our webhook when the calendar changes. A watch lives for a week at most. */
export async function watchCalendar(): Promise<{ expiration: string }> {
  // An empty line in the settings, as in .env.example, counts as missing.
  const address = process.env.GOOGLE_WEBHOOK_URL || `${siteUrl}/api/google-calendar-webhook`
  return asServiceAccount('POST', eventsUrl('/watch'), {
    id: randomUUID(),
    type: 'web_hook',
    address,
    token: calendarWebhookToken(),
    params: { ttl: String(7 * 24 * 60 * 60) },
  })
}
