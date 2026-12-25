import { shiftDay, type Activity } from './activities'
import { siteUrl } from './site'

const escape = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n')

/** A line may be 75 bytes long. Longer ones go on after a line break and a space, never in the middle of a letter. */
function fold(line: string): string {
  let [folded, bytes] = ['', 0]
  for (const letter of line) {
    const size = Buffer.byteLength(letter)
    if (bytes + size > 75) [folded, bytes] = [`${folded}\r\n `, 1]
    folded += letter
    bytes += size
  }
  return folded
}

/** `2027-03-01T10:00:00+01:00` as `20270301T090000Z`. In UTC the time is right in every calendar, summer and winter. */
const moment = (value: string | number | Date) => new Date(value).toISOString().replace(/[-:]|\.\d+/g, '')
const day = (value: string) => value.replaceAll('-', '')

/** One activity as an iCalendar file (RFC 5545), for "Lägg till i kalendern". */
export function calendarFile(activity: Activity, now = new Date()): string {
  const { id, title, start, end, allDay, location, text } = activity
  const url = `${siteUrl}/aktivitet/${encodeURIComponent(id)}`
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kliv IF//klivif.se//SV',
    'BEGIN:VEVENT',
    `UID:${escape(id)}@klivif.se`,
    `DTSTAMP:${moment(now)}`,
    ...(allDay
      ? [`DTSTART;VALUE=DATE:${day(start)}`, `DTEND;VALUE=DATE:${day(shiftDay(end, 1))}`] // The end is the day after.
      : [`DTSTART:${moment(start)}`, ...(Date.parse(end) > Date.parse(start) ? [`DTEND:${moment(end)}`] : [])]),
    `SUMMARY:${escape(title)}`,
    ...(location ? [`LOCATION:${escape(location)}`] : []),
    `DESCRIPTION:${escape([text, url].filter(Boolean).join('\n\n'))}`,
    `URL:${url}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(fold).join('\r\n')
}
