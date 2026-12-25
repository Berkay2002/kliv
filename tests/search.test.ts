import { existsSync } from 'node:fs'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { nextHoliday, holidays } from '@/config/holidays'
import robots from '@/app/robots'
import sitemap from '@/app/sitemap'
import { holidayNews } from '@/lib/activities'
import { activityData, clubData } from '@/lib/structured-data'

afterEach(() => vi.unstubAllGlobals())

describe('search engines', () => {
  it('get only pages that exist, and every coming activity', async () => {
    vi.stubEnv('GOOGLE_CALENDAR_ID', 'x')
    vi.stubEnv('GOOGLE_CALENDAR_API_KEY', 'x')
    vi.stubGlobal('fetch', async () => Response.json({ items: [{ id: 'lov', start: { date: '2099-01-01' }, end: { date: '2099-01-02' } }] }))
    const paths = (await sitemap()).map(({ url }) => new URL(url).pathname)
    expect(paths).toContain('/aktivitet/lov')
    for (const path of paths.filter(path => !path.startsWith('/aktivitet/'))) expect(existsSync(`app${path}/page.tsx`), path).toBe(true)
    expect(robots().sitemap).toBe('https://www.klivif.se/sitemap.xml')
  })

  it('get pictures of the club that exist', () => {
    expect(existsSync(`public${new URL(clubData.logo).pathname}`)).toBe(true)
    expect(existsSync(`app${new URL(clubData.image).pathname}`)).toBe(true)
  })

  it('get the full address for something in our own hall', () => {
    const event = { id: '1', title: 'Judo', start: '2099-01-01', end: '2099-01-01', allDay: true, text: '', image: '', linkText: '', link: '' }
    expect(activityData({ ...event, location: 'Kärsbyhallen' }).location.address).toMatchObject({ postalCode: '145 71' })
    expect(activityData({ ...event, location: 'Tomtbergavägen 12' }).location.address).toBe('Tomtbergavägen 12')
  })
})

it('has the school holidays in order', () => {
  expect(holidays.map(({ start }) => start)).toEqual(holidays.map(({ start }) => start).sort())
  for (const { start, end } of holidays) expect(end >= start).toBe(true)
})

describe('the next school holiday', () => {
  // A list of its own, so that new dates in config/holidays.ts every summer don't break the tests.
  const real = [...holidays]
  beforeAll(() => {
    holidays.splice(0, Infinity,
      { name: 'jullovet', start: '2026-12-19', end: '2027-01-07' },
      { name: 'sportlovet', start: '2027-03-01', end: '2027-03-05' },
      { name: 'påsklovet', start: '2027-03-30', end: '2027-04-02' })
  })
  afterAll(() => { holidays.splice(0, Infinity, ...real) })

  it('is the one that is going on, then the one after, then none', () => {
    expect(nextHoliday(new Date('2026-12-25'))?.name).toBe('jullovet')
    expect(nextHoliday(new Date('2027-01-08T10:00:00Z'))?.name).toBe('sportlovet')
    expect(nextHoliday(new Date('2027-03-05T20:00:00Z'))?.name).toBe('sportlovet')
    expect(nextHoliday(new Date('2027-03-06T10:00:00Z'))?.name).toBe('påsklovet')
    expect(nextHoliday(new Date('2099-01-01'))).toBeUndefined()
  })

  it('is told in a sentence', () => {
    expect(holidayNews(new Date('2026-12-25'))).toBe('Jullovet pågår till 7 januari.')
    expect(holidayNews(new Date('2027-01-08T10:00:00Z'))).toBe('Nästa lov är sportlovet, 1–5 mars.')
    expect(holidayNews(new Date('2099-01-01'))).toBe('')
  })
})
