import type { Activity } from './activities'
import { dayOf, formatDays, lastMoment, shiftDay } from './activity-dates'

const NAMES = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön']

/** The week, Monday to Sunday, of the first day that is left. Goes straight into the Week component. */
export function weekOf(period: Pick<Activity, 'start' | 'end'>, now = new Date()) {
  const today = dayOf(now.toISOString())
  const [start, end] = [dayOf(period.start), dayOf(lastMoment(period))]
  const next = start > today ? start : today
  const active = (new Date(next).getUTCDay() + 6) % 7
  const dates = NAMES.map((_, i) => shiftDay(next, i - active))
  return {
    days: dates.map((date, i) => `${NAMES[i]} ${Number(date.slice(8))}`),
    active,
    until: dates.findLastIndex(date => date <= end),
  }
}

/** `['mån', '30', 'mars']`, for the narrow bars. */
export function shortDate(value: string): [weekday: string, day: string, month: string] {
  const [weekday, day, month] = formatDays({ start: value, end: value }).split(' ')
  return [weekday.slice(0, 3), day, month.length > 4 ? month.slice(0, 3) : month]
}
