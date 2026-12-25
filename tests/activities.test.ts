import { generateKeyPairSync } from 'node:crypto'
import { hasRemoteMatch } from 'next/dist/shared/lib/match-remote-pattern'
import { describe, expect, it, vi } from 'vitest'
import { daysAndHours, formatDays, formatDescription, formatTime, getActivities, groupSeries, parseDescription, toActivity, toCalendarEvent } from '@/lib/activities'
import { listEvents } from '@/lib/google'

describe('the description of a calendar event', () => {
  it('survives being saved and read again, line breaks included', () => {
    const fields = { age: '7-12', price: '0', signup: 'no', text: 'Rad ett\nKl: 10.00\n\nRad två', image: '/images/events/hostlov.webp', linkText: 'Läs mer', link: '/judo' }
    expect(parseDescription(formatDescription(fields))).toEqual(fields)
  })

  it('can be plain text or the HTML of Google’s editor', () => {
    expect(parseDescription('Kom och prova!').text).toBe('Kom och prova!')
    expect(parseDescription('image: /images/a.webp<br>content: Hej &amp; välkommen<br>Rad två')).toMatchObject({ image: '/images/a.webp', text: 'Hej & välkommen\nRad två' })
  })

  it('keeps everything the administrator wrote, even words that look like fields or tags', () => {
    const fields = { age: '', price: '', signup: '', text: 'Barn <12 år är gratis. Barn >12 år betalar.\nMejla Kliv <kontakt@klivif.se> &lt; i dag\nimage: ta med en bild\nprice: 50\ndescription: x', image: '', linkText: '', link: '' }
    expect(parseDescription(formatDescription(fields))).toEqual(fields)
  })

  it('may have all fields on one line, as the first version of the site saved them', () => {
    expect(parseDescription('image: /images/a.webp ctaText: Läs mer ctaLink: /judo content: Kom och prova!'))
      .toEqual({ age: '', price: '', signup: '', image: '/images/a.webp', linkText: 'Läs mer', link: '/judo', text: 'Kom och prova!' })
  })

  it('never passes on a script link or a picture from an unknown place', () => {
    const { link, image } = parseDescription('image: https://evil.example/x.png\nctaLink: javascript:alert(1)\ncontent: x')
    expect([link, image]).toEqual(['', ''])
    expect(['//evil.example', '/\\evil.example'].map(url => parseDescription(`ctaLink: ${url}\ncontent: x`).link)).toEqual(['', ''])
  })
})

it.each([
  ['kliv', ['https://res.cloudinary.com/kliv/image/upload/v1/a.jpg']],
  ['', []],
])('only pictures of the club are shown, and only they use our image service, when the cloud is "%s"', async (cloud, allowed) => {
  vi.stubEnv('NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME', cloud)
  vi.resetModules()
  const { images } = (await import('../next.config.js')).default
  const { isAllowedImage } = await import('@/lib/activities')
  const pictures = ['kliv/image/upload/v1/a.jpg', 'kliv/image/fetch/https://evil.example/a.jpg', 'someone/image/upload/v1/a.jpg', 'kliv2/image/upload/a.jpg'].map(path => `https://res.cloudinary.com/${path}`)
  expect(pictures.filter(isAllowedImage)).toEqual(allowed)
  expect(pictures.filter(url => hasRemoteMatch([], images!.remotePatterns!, new URL(url)))).toEqual(allowed)
  expect(isAllowedImage('/images/events/hostlov.webp')).toBe(true)
})

describe('dates', () => {
  const holiday = toActivity({ id: '1', start: { date: '2027-03-01' }, end: { date: '2027-03-06' } })

  it('say nothing about the hours when no time is given', () => {
    expect(daysAndHours(holiday)).toEqual(['1–5 mars', ''])
  })

  it('end on the last day, not the day after as Google counts', () => {
    expect([holiday.end, formatDays(holiday), formatTime(holiday)]).toEqual(['2027-03-05', '1–5 mars', ''])
    expect(toCalendarEvent(holiday).end?.date).toBe('2027-03-06')
  })

  it('are written in Swedish local time', () => {
    const evening = { start: '2027-03-01T17:30:00Z', end: '2027-03-01T19:30:00Z', allDay: false }
    expect([formatDays(evening), formatTime(evening)]).toEqual(['måndag 1 mars', '18.30–20.30'])
    expect(formatDays({ start: '2027-03-01T17:00:00+01:00', end: '2027-03-02T00:00:00+01:00' })).toBe('måndag 1 mars')
    expect(daysAndHours(evening).join(' ')).toBe('måndag 1 mars kl. 18.30–20.30')
    expect(formatDays({ start: '2027-03-30', end: '2027-04-02' })).toBe('30 mars – 2 april')
  })
})

describe('an activity that comes every week', () => {
  it('is one group, and a day with another time stands alone', () => {
    const on = (day: string, hour = '16') => toActivity({ id: `judo_202703${day}T${hour}0000Z`, summary: 'Judo', start: { dateTime: `2027-03-${day}T${hour}:00:00Z` }, end: { dateTime: `2027-03-${day}T18:00:00Z` } })
    const other = toActivity({ id: 'schack', summary: 'Judo', start: { date: '2027-03-09' }, end: { date: '2027-03-10' } })
    const groups = groupSeries([on('01'), on('08'), other, on('15', '17'), on('22')])
    expect(groups.map(days => days.map(({ start }) => start.slice(8, 10)))).toEqual([['01', '08', '22'], ['09'], ['15']])
    // A day for others, or one that costs money, must not hide behind the first.
    for (const change of [{ age: '13-16' }, { price: '50' }, { signup: 'yes' }]) {
      expect(groupSeries([on('01'), { ...on('08'), ...change }, on('22')]), JSON.stringify(change)).toHaveLength(2)
    }
  })
})

describe('upcoming activities', () => {
  it('are all found when Google gives them in several pages, but never without an end', async () => {
    vi.stubEnv('GOOGLE_CALENDAR_ID', 'x')
    vi.stubEnv('GOOGLE_CALENDAR_API_KEY', 'x')
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } })
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL', 'x')
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY', privateKey)
    let pages = 3
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.includes('/token')) return Response.json({ access_token: 'x' })
      const page = Number(new URL(url).searchParams.get('pageToken') ?? 1)
      return Response.json({ items: [{ id: `${page}`, start: { date: '2099-03-01' } }], nextPageToken: page < pages ? `${page + 1}` : undefined })
    }))
    expect((await getActivities())?.map(({ id }) => id)).toEqual(['1', '2', '3'])
    expect((await listEvents()).map(({ id }) => id)).toEqual(['1', '2', '3'])
    pages = Infinity
    expect(await listEvents()).toHaveLength(10)
  })

  it('leave out what is over, and are null when the calendar can’t be read', async () => {
    vi.stubEnv('GOOGLE_CALENDAR_ID', 'x')
    vi.stubEnv('GOOGLE_CALENDAR_API_KEY', 'x')
    const day = (date: string, next: string) => ({ id: date, start: { date }, end: { date: next } })
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ items: [day('2027-03-01', '2027-03-02'), day('2027-03-02', '2027-03-03')] })))
    expect((await getActivities(new Date('2027-03-02T20:00:00Z')))?.map(({ id }) => id)).toEqual(['2027-03-02'])

    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await getActivities()).toBeNull()
    // On the live site the error goes on to Next.js, which keeps the last page that worked.
    vi.stubEnv('NODE_ENV', 'production')
    await expect(getActivities()).rejects.toThrow('No answer from Google')
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })))
    await expect(getActivities()).rejects.toThrow('500')
    vi.stubEnv('GOOGLE_CALENDAR_ID', '')
    expect(await getActivities()).toBeNull()
  })
  it('stop waiting for a calendar that never answers, even though Next.js drops the signal', async () => {
    vi.stubEnv('NODE_ENV', 'test')
    vi.stubEnv('GOOGLE_CALENDAR_ID', 'x')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const limit = new AbortController()
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(limit.signal)
    vi.stubGlobal('fetch', () => new Promise(() => {}))
    const activities = getActivities()
    limit.abort()
    expect(await activities).toBeNull()
    vi.mocked(AbortSignal.timeout).mockRestore()
  })
})
