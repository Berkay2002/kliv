import { nextHoliday } from '@/config/holidays'
import type { Activity } from './activities'

// Its own file, because the admin page uses it in the browser and activities.ts brings all of lib/google.ts.

export const TIME_ZONE = 'Europe/Stockholm'

const format = (options: Intl.DateTimeFormatOptions, value: string) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE, ...options }).format(new Date(value.length === 10 ? `${value}T12:00:00Z` : value))

const dayOf = (value: string) => format({ dateStyle: 'short' }, value)

/** `måndag 1 mars`, or `1–5 mars` and `30 mars – 2 april` for several days. */
export function formatDays({ start, end: endsAt }: Pick<Activity, 'start' | 'end'>): string {
  // Something that ends at midnight is over the day before.
  const end = endsAt.length > 10 && Date.parse(endsAt) > Date.parse(start) ? new Date(Date.parse(endsAt) - 1).toISOString() : endsAt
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
