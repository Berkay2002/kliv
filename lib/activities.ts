import { nextHoliday } from '@/config/holidays'
import { CalendarError, listPublicEvents, type CalendarEvent } from './google'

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

/** Google's editor saves HTML. Turn it back into plain text with line breaks. */
function plainText(html: string): string {
  return html
    .replace(/<br\s*\/?>|<\/(p|div|li|ul|ol)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '– ')
    .replace(/<\/?[a-z][^>]*>/gi, '') // Only tags: "barn <12 år" is text.
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Links and pictures come from the calendar, so only our own paths and ordinary web and mail addresses are let through. */
export const isSafeLink = (href: string) => /^\/(?![/\\])[^\s]*$/.test(href) || /^(https?:\/\/|mailto:)[^\s]+$/.test(href)
export const isAllowedImage = (src: string) => /^\/images\/[^\s]+$/.test(src) || /^https:\/\/res\.cloudinary\.com\/[^\s]+$/.test(src)

/**
 * The calendar keeps the extra fields as `image: …`, `ctaText: …` and `ctaLink: …` before `content: …`, normally one
 * per line. Everything after `content:` is the text. A description without these fields is used as it is.
 */
export function parseDescription(description = ''): Pick<Activity, 'text' | 'image' | 'linkText' | 'link'> {
  const whole = plainText(description)
  const [, head, content] = /^((?:\s*(?:image|ctaText|ctaLink|description):[\s\S]*?)?)(?:^|\s)content:([\s\S]*)$/.exec(whole) ?? []
  if (content === undefined) return { text: whole, image: '', linkText: '', link: '' }

  const field = (name: string) =>
    new RegExp(`(?:^|\\s)${name}:([\\s\\S]*?)(?=\\s(?:image|ctaText|ctaLink|description):|$)`).exec(head)?.[1].trim() ?? ''
  const [image, link] = [field('image'), field('ctaLink')]
  return {
    text: content.trim() || field('description'),
    image: isAllowedImage(image) ? image : '',
    linkText: field('ctaText'),
    link: isSafeLink(link) ? link : '',
  }
}

export function formatDescription({ text, image, linkText, link }: Pick<Activity, 'text' | 'image' | 'linkText' | 'link'>): string {
  return [image && `image: ${image}`, link && linkText && `ctaText: ${linkText}`, link && `ctaLink: ${link}`, `content: ${text}`]
    .filter(Boolean)
    .join('\n')
    // Google reads the description as HTML.
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export const shiftDay = (date: string, days: number) =>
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

/**
 * Upcoming activities in order. Null when the site has no calendar settings, or when Google fails during a build.
 * On the live site a failure is thrown instead: Next.js then keeps showing the last page that worked. For that,
 * the tag `activities` must be refreshed in the background ('max') and never expired at once.
 */
export async function getActivities(now = new Date()): Promise<Activity[] | null> {
  try {
    return (await listPublicEvents()).filter(event => event.status !== 'cancelled').map(toActivity).filter(activity => !isOver(activity, now))
  } catch (error) {
    console.error('The calendar could not be read:', error instanceof Error ? error.message : 'unknown error')
    const isLive = process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build'
    if (isLive && !(error instanceof CalendarError && error.status === 0)) throw error
    return null
  }
}

const format = (options: Intl.DateTimeFormatOptions, value: string) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE, ...options }).format(new Date(value.length === 10 ? `${value}T12:00:00Z` : value))

/** The day in Sweden, as `2027-03-01`. */
export const dayOf = (value: string) => format({ dateStyle: 'short' }, value)

/** The last moment that counts: something that ends at midnight is over the day before. */
export const lastMoment = ({ start, end }: Pick<Activity, 'start' | 'end'>) =>
  end.length > 10 && Date.parse(end) > Date.parse(start) ? new Date(Date.parse(end) - 1).toISOString() : end

/** `måndag 1 mars`, or `1–5 mars` and `30 mars – 2 april` for several days. */
export function formatDays(activity: Pick<Activity, 'start' | 'end'>): string {
  const [start, end] = [activity.start, lastMoment(activity)]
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

/** `Nästa lov är sportlovet, 1–5 mars.` or `Jullovet pågår till 7 januari.`, or nothing when the list has run out. */
export function holidayNews(now = new Date()): string {
  const holiday = nextHoliday(now)
  if (!holiday) return ''
  const { name, start, end } = holiday
  if (start > now.toLocaleDateString('sv-SE', { timeZone: TIME_ZONE })) return `Nästa lov är ${name}, ${formatDays(holiday)}.`
  return `${name[0].toUpperCase()}${name.slice(1)} pågår till ${format({ day: 'numeric', month: 'long' }, end)}.`
}
