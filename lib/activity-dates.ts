import { activityPage } from '@/config/content'
import { nextHoliday } from '@/config/holidays'
import type { Activity } from './activities'

// Its own file, because the admin page uses it in the browser and activities.ts brings all of lib/google.ts.

export const TIME_ZONE = 'Europe/Stockholm'

const format = (options: Intl.DateTimeFormatOptions, value: string) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE, ...options }).format(new Date(value.length === 10 ? `${value}T12:00:00Z` : value))

/**
 * A whole day (`2027-03-01`) or a day with a time (`2027-03-01T10:00:00`). A date field gives year 0002 while someone types
 * 2027, and the browser can't always show such a year in Swedish time. 30 February is no day, though JavaScript reads it as 2 March.
 */
export function isWholeDate(value: string, allDay: boolean): boolean {
  const day = value.slice(0, 10)
  return (allDay ? /^[1-9]\d{3}-\d\d-\d\d$/ : /^[1-9]\d{3}-\d\d-\d\dT\d\d:\d\d:00$/).test(value)
    && !Number.isNaN(Date.parse(value)) && shiftDay(day, 0) === day
}

/** The day in Sweden, as `2027-03-01`. */
export const dayOf = (value: string) => format({ dateStyle: 'short' }, value)

export const shiftDay = (date: string, days: number) =>
  new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)

/**
 * The calendar is read up to this day. Without a last day, a weekly event that never ends would fill the whole list.
 * An activity from this day on would be saved and then never be seen.
 */
export const twoYearsAhead = () => new Date(Date.now() + 730 * 86_400_000).toISOString().slice(0, 10)
export const isTooFar = (value: string) => value.slice(0, 10) >= twoYearsAhead()
export const tooFar = 'Välj en dag inom två år från i dag.'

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

/** `['måndag 1 mars', 'kl. 10.00–15.00']` or `['1–5 mars,', 'hela dagen']`. Two parts, so that a line never breaks inside the time. */
export const daysAndHours = (activity: Pick<Activity, 'start' | 'end' | 'allDay'>): [days: string, hours: string] =>
  activity.allDay ? [`${formatDays(activity)},`, activityPage.allDay] : [formatDays(activity), `kl. ${formatTime(activity)}`]

/** `Nästa lov är sportlovet, 1–5 mars.` or `Jullovet pågår till 7 januari.`, or nothing when the list has run out. */
export function holidayNews(now = new Date()): string {
  const holiday = nextHoliday(now)
  if (!holiday) return ''
  const { name, start, end } = holiday
  if (start > now.toLocaleDateString('sv-SE', { timeZone: TIME_ZONE })) return `Nästa lov är ${name}, ${formatDays(holiday)}.`
  return `${name[0].toUpperCase()}${name.slice(1)} pågår till ${format({ day: 'numeric', month: 'long' }, end)}.`
}
