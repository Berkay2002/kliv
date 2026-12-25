import { formatTime, shiftDay, TIME_ZONE } from './activity-dates'
import { readFacts } from './activity-facts'
import { CalendarError, listPublicEvents, seriesId, type CalendarEvent } from './google'
import { isSafeLink } from './site'

export { dayOf, daysAndHours, formatDays, formatTime, holidayNews, lastMoment, shiftDay } from './activity-dates'
export { isSafeLink } from './site'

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
  /** `7-12` or `alla barn`. This and the next two are empty when the club hasn't filled them in. */
  age: string
  /** Whole kronor. `0` is free. */
  price: string
  /** `yes` or `no`: whether they must sign up. */
  signup: string
  text: string
  image: string
  linkText: string
  link: string
}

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

const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
/** Pictures come from the calendar, so only our own and those that were uploaded are let through. next.config.js allows the same. */
export const isAllowedImage = (src: string) =>
  !/\s/.test(src) && (/^\/images\/./.test(src) || Boolean(cloud && src.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`)))

type Described = Pick<Activity, 'age' | 'price' | 'signup' | 'text' | 'image' | 'linkText' | 'link'>
const FIELDS = 'age|price|signup|image|ctaText|ctaLink|description'
const HEAD = new RegExp(`^((?:\\s*(?:${FIELDS}):[\\s\\S]*?)?)(?:^|\\s)content:([\\s\\S]*)$`)

/**
 * The calendar keeps the extra fields as `age: …`, `image: …`, `ctaLink: …` and so on before `content: …`, normally one
 * per line. Everything after `content:` is the text. A description without these fields is used as it is.
 */
export function parseDescription(description = ''): Described {
  const whole = plainText(description)
  const [, head, content] = HEAD.exec(whole) ?? []
  if (content === undefined) return { age: '', price: '', signup: '', text: whole, image: '', linkText: '', link: '' }

  const field = (name: string) =>
    new RegExp(`(?:^|\\s)${name}:([\\s\\S]*?)(?=\\s(?:${FIELDS}):|$)`).exec(head)?.[1].trim() ?? ''
  const [image, link] = [field('image'), field('ctaLink')]
  return {
    ...readFacts({ age: field('age'), price: field('price'), signup: field('signup') }),
    text: content.trim() || field('description'),
    image: isAllowedImage(image) ? image : '',
    linkText: field('ctaText'),
    link: isSafeLink(link) ? link : '',
  }
}

export function formatDescription({ age, price, signup, text, image, linkText, link }: Described): string {
  return [
    age && `age: ${age}`, price && `price: ${price}`, signup && `signup: ${signup}`,
    image && `image: ${image}`, link && linkText && `ctaText: ${linkText}`, link && `ctaLink: ${link}`, `content: ${text}`,
  ]
    .filter(Boolean)
    .join('\n')
    // Google reads the description as HTML.
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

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
      ? { date: value, dateTime: null }
      : { dateTime: value, date: null, timeZone: TIME_ZONE }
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

/** One group per activity: the days of a series stand together, unless one of them has another name, time, place, age, price or sign-up. */
export const groupSeries = (activities: Activity[]): Activity[][] =>
  [...Map.groupBy(activities, activity =>
    [seriesId(activity.id), activity.title, formatTime(activity), activity.location, activity.age, activity.price, activity.signup].join('\n')).values()]
