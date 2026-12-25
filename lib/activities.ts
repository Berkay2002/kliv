import { listPublicEvents, type CalendarEvent } from './google'

/** One holiday activity, as the pages, the mails and the admin form see it. */
export interface Activity {
  id: string
  title: string
  /** ISO date (`2027-03-01`) for a whole day, otherwise an ISO date and time. */
  start: string
  /** Last day, or end time. Equal to `start` when no end is given. */
  end: string
  allDay: boolean
  location: string
  text: string
  image: string
  linkText: string
  link: string
}

const TIME_ZONE = 'Europe/Stockholm'
const FIELDS = ['image', 'ctaText', 'ctaLink', 'content', 'description'] as const
type Field = (typeof FIELDS)[number]

/** Google's editor saves HTML. Turn it back into plain text with line breaks. */
function plainText(html: string): string {
  return html
    .replace(/<br\s*\/?>|<\/(p|div|li|ul|ol)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '– ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Links and pictures come from the calendar, so only our own paths and https addresses are let through. */
export const isSafeLink = (href: string) => /^\/(?!\/)/.test(href) || /^https:\/\/[^\s]+$/.test(href)
export const isAllowedImage = (src: string) => /^\/images\/[^\s]+$/.test(src) || /^https:\/\/res\.cloudinary\.com\/[^\s]+$/.test(src)

/**
 * The calendar keeps the extra fields as `image: …`, `ctaText: …`, `ctaLink: …` and `content: …` lines in the
 * description. A description without them is used as it is.
 */
export function parseDescription(description = ''): Pick<Activity, 'text' | 'image' | 'linkText' | 'link'> {
  const text = plainText(description)
  const found: Partial<Record<Field, string>> = {}

  if (/(^|\n)\s*content:/.test(text)) {
    let current: Field | undefined
    for (const line of text.split('\n')) {
      const field = FIELDS.find(name => line.trimStart().startsWith(`${name}:`))
      if (field) {
        current = field
        found[field] = line.trimStart().slice(field.length + 1).trim()
      } else if (current) {
        found[current] += `\n${line}`
      }
    }
  } else {
    found.content = text
  }

  const image = found.image?.trim() ?? ''
  const link = found.ctaLink?.trim() ?? ''
  return {
    text: (found.content || found.description || '').trim(),
    image: isAllowedImage(image) ? image : '',
    linkText: found.ctaText?.trim() ?? '',
    link: isSafeLink(link) ? link : '',
  }
}

export function formatDescription({ text, image, linkText, link }: Pick<Activity, 'text' | 'image' | 'linkText' | 'link'>): string {
  return [image && `image: ${image}`, link && linkText && `ctaText: ${linkText}`, link && `ctaLink: ${link}`, `content: ${text}`]
    .filter(Boolean)
    .join('\n')
}

const shiftDay = (date: string, days: number) =>
  new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)

export function toActivity(event: CalendarEvent): Activity {
  const allDay = !event.start?.dateTime
  const start = event.start?.dateTime ?? event.start?.date ?? ''
  // Google counts a whole-day event up to, but not including, its end date.
  const lastDay = event.end?.date ? shiftDay(event.end.date, -1) : start
  return {
    id: event.id,
    title: event.summary?.trim() || 'Aktivitet',
    start,
    end: allDay ? (lastDay > start ? lastDay : start) : (event.end?.dateTime ?? start),
    allDay,
    location: event.location?.trim() ?? '',
    ...parseDescription(event.description),
  }
}

/** The opposite of toActivity(), for what the administrator saves. Times are local times in Sweden. */
export function toCalendarEvent(activity: Omit<Activity, 'id'>): Omit<CalendarEvent, 'id'> {
  // null tells Google to drop the other kind of date when an event changes between whole day and fixed time.
  const moment = (value: string) =>
    activity.allDay
      ? { date: value, dateTime: null as unknown as undefined }
      : { dateTime: value, date: null as unknown as undefined, timeZone: TIME_ZONE }
  return {
    summary: activity.title,
    location: activity.location,
    description: formatDescription(activity),
    start: moment(activity.start),
    end: moment(activity.allDay ? shiftDay(activity.end, 1) : activity.end),
  }
}

const isOver = ({ end, allDay }: Activity, now: Date) =>
  allDay ? end < now.toLocaleDateString('sv-SE', { timeZone: TIME_ZONE }) : Date.parse(end) < now.getTime()

/** Upcoming activities in order, or null when the calendar can't be read. */
export async function getActivities(now = new Date()): Promise<Activity[] | null> {
  try {
    return (await listPublicEvents()).filter(event => event.status !== 'cancelled').map(toActivity).filter(activity => !isOver(activity, now))
  } catch (error) {
    console.error('The calendar could not be read:', error instanceof Error ? error.message : 'unknown error')
    return null
  }
}

const format = (options: Intl.DateTimeFormatOptions, value: string) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE, ...options }).format(new Date(value.length === 10 ? `${value}T12:00:00Z` : value))

const dayOf = (value: string) => format({ dateStyle: 'short' }, value)

/** `måndag 1 mars`, or `1–5 mars` and `30 mars – 2 april` for several days. */
export function formatDays({ start, end }: Pick<Activity, 'start' | 'end'>): string {
  if (dayOf(start) === dayOf(end)) return format({ weekday: 'long', day: 'numeric', month: 'long' }, start)
  const [first, last] = [start, end].map(value => format({ day: 'numeric', month: 'long' }, value))
  const sameMonth = dayOf(start).slice(0, 7) === dayOf(end).slice(0, 7)
  return sameMonth ? `${format({ day: 'numeric' }, start)}–${last}` : `${first} – ${last}`
}

/** `10.00–15.00`, `10.00`, or an empty text for a whole day. */
export function formatTime({ start, end, allDay }: Pick<Activity, 'start' | 'end' | 'allDay'>): string {
  if (allDay) return ''
  const [from, to] = [start, end].map(value => format({ hour: '2-digit', minute: '2-digit' }, value).replace(':', '.'))
  return from === to ? from : `${from}–${to}`
}
