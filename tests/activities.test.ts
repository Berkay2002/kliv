import { describe, expect, it, vi } from 'vitest'
import { formatDays, formatDescription, formatTime, getActivities, parseDescription, toActivity, toCalendarEvent } from '@/lib/activities'

describe('the description of a calendar event', () => {
  it('survives being saved and read again, line breaks included', () => {
    const fields = { text: 'Rad ett\nKl: 10.00\n\nRad två', image: '/images/events/hostlov.webp', linkText: 'Läs mer', link: '/judo' }
    expect(parseDescription(formatDescription(fields))).toEqual(fields)
  })

  it('can be plain text or the HTML of Google’s editor', () => {
    expect(parseDescription('Kom och prova!').text).toBe('Kom och prova!')
    expect(parseDescription('image: /images/a.webp<br>content: Hej &amp; välkommen<br>Rad två')).toMatchObject({ image: '/images/a.webp', text: 'Hej & välkommen\nRad två' })
  })

  it('never passes on a script link or a picture from an unknown place', () => {
    const { link, image } = parseDescription('image: https://evil.example/x.png\nctaLink: javascript:alert(1)\ncontent: x')
    expect([link, image]).toEqual(['', ''])
    expect(parseDescription('ctaLink: //evil.example\ncontent: x').link).toBe('')
  })
})

describe('dates', () => {
  const holiday = toActivity({ id: '1', start: { date: '2027-03-01' }, end: { date: '2027-03-06' } })

  it('end on the last day, not the day after as Google counts', () => {
    expect([holiday.end, formatDays(holiday), formatTime(holiday)]).toEqual(['2027-03-05', '1–5 mars', ''])
    expect(toCalendarEvent(holiday).end?.date).toBe('2027-03-06')
  })

  it('are written in Swedish local time', () => {
    const evening = { start: '2027-03-01T17:30:00Z', end: '2027-03-01T19:30:00Z', allDay: false }
    expect([formatDays(evening), formatTime(evening)]).toEqual(['måndag 1 mars', '18.30–20.30'])
    expect(formatDays({ start: '2027-03-30', end: '2027-04-02' })).toBe('30 mars – 2 april')
  })
})

describe('upcoming activities', () => {
  it('leave out what is over, and are null when the calendar can’t be read', async () => {
    vi.stubEnv('GOOGLE_CALENDAR_ID', 'x')
    vi.stubEnv('GOOGLE_CALENDAR_API_KEY', 'x')
    const day = (date: string, next: string) => ({ id: date, start: { date }, end: { date: next } })
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ items: [day('2027-03-01', '2027-03-02'), day('2027-03-02', '2027-03-03')] })))
    expect((await getActivities(new Date('2027-03-02T20:00:00Z')))?.map(({ id }) => id)).toEqual(['2027-03-02'])

    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await getActivities()).toBeNull()
  })
})
