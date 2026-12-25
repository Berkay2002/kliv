import { describe, expect, it } from 'vitest'
import type { Activity } from '@/lib/activities'
import { calendarFile } from '@/lib/calendar-file'
import { shortDate, weekOf } from '@/lib/week'

const activity: Activity = {
  id: 'prov1', title: 'Schack', start: '2027-03-30T10:00:00+02:00', end: '2027-03-30T15:00:00+02:00',
  allDay: false, location: '', age: '', price: '', signup: '', text: '', image: '', linkText: '', link: '',
}
const lines = (changes: Partial<Activity>) =>
  calendarFile({ ...activity, ...changes }, new Date('2026-12-25T12:00:00Z')).replaceAll('\r\n ', '').split('\r\n')

describe('the file for "Lägg till i kalendern"', () => {
  it('has the right moment in summer and winter time', () => {
    expect(lines({})).toEqual(expect.arrayContaining(['DTSTART:20270330T080000Z', 'DTEND:20270330T130000Z', 'DTSTAMP:20261225T120000Z', 'UID:prov1@klivif.se']))
    expect(lines({ start: '2027-03-01T10:00:00+01:00', end: '2027-03-01T10:00:00+01:00' })).toContain('DTSTART:20270301T090000Z')
  })

  it('leaves out an end that isn’t known, and a place that isn’t known', () => {
    const file = lines({ end: activity.start }).join('\n')
    expect(file).not.toMatch(/DTEND|LOCATION/)
  })

  it('has whole days, and ends on the day after as calendars count', () => {
    expect(lines({ allDay: true, start: '2027-03-01', end: '2027-03-05' })).toEqual(expect.arrayContaining(['DTSTART;VALUE=DATE:20270301', 'DTEND;VALUE=DATE:20270306']))
  })

  it('keeps commas, semicolons, backslashes and line breaks as text, so that nothing can add its own lines', () => {
    const file = lines({ title: 'Spel; lek, \\o/', text: 'Rad ett\r\nATTACH:x\rEND:VEVENT\nRad fyra' })
    expect(file).toContain('SUMMARY:Spel\\; lek\\, \\\\o/')
    expect(file).toContain('DESCRIPTION:Rad ett\\nATTACH:x\\nEND:VEVENT\\nRad fyra\\n\\nhttps://www.klivif.se/aktivitet/prov1')
  })

  it('has no line over 75 bytes, and breaks none in the middle of a letter', () => {
    const title = 'Å'.repeat(200)
    const file = calendarFile({ ...activity, title })
    for (const line of file.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75)
    expect(file.replaceAll('\r\n ', '')).toContain(`SUMMARY:${title}`)
    expect(file.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })
})

describe('the week of an activity', () => {
  const now = new Date('2026-12-25T12:00:00Z')

  it('goes from Monday to Sunday, across months', () => {
    expect(weekOf({ start: '2027-03-30', end: '2027-04-02' }, now)).toEqual({ days: ['mån 29', 'tis 30', 'ons 31', 'tor 1', 'fre 2', 'lör 3', 'sön 4'], active: 1, until: 4 })
    expect(weekOf({ start: '2027-03-07T10:00:00+01:00', end: '2027-03-08T00:00:00+01:00' }, now)).toMatchObject({ active: 6, until: 6 })
  })

  it('is this week when the activity has begun, and ends on Sunday when it goes on', () => {
    expect(weekOf({ start: '2027-06-14', end: '2027-07-02' }, new Date('2027-06-23T10:00:00Z'))).toEqual({ days: ['mån 21', 'tis 22', 'ons 23', 'tor 24', 'fre 25', 'lör 26', 'sön 27'], active: 2, until: 6 })
  })

  it('has short names for the narrow bars', () => {
    expect([shortDate('2027-09-30'), shortDate('2027-06-14T11:00:00+02:00')]).toEqual([['tor', '30', 'sep'], ['mån', '14', 'juni']])
  })
})
