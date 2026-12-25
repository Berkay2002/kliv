import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import HomePage, * as home from '@/app/page'
import HolidayPage, * as holiday from '@/app/lovaktiviteter/page'

const calendarWith = (...prices: string[]) =>
  vi.stubGlobal('fetch', async () => Response.json({
    items: prices.map((price, i) => ({ id: `${i}`, summary: 'Simning', description: `price: ${price}\ncontent: Kom!`, start: { date: `2099-01-0${i + 1}` }, end: { date: `2099-01-0${i + 2}` } })),
  }))

/** All that the two pages say about holiday activities, also to search engines. The judo training has its own "gratis". */
async function claims() {
  const pages = [renderToStaticMarkup(await HomePage()), renderToStaticMarkup(await HolidayPage())]
  const search = await Promise.all([home.generateMetadata(), holiday.generateMetadata()])
  const all = [...pages, ...search.map(data => JSON.stringify(data))].join('\n')
  return all.match(/gratis lovaktiviteter|Gratis <\/span><span>på loven|idrotter gratis|kostar det ingenting|Det kostar ingenting|dela-lovaktiviteter/gi) ?? []
}

describe('what the site says about the price of holiday activities', () => {
  beforeEach(() => {
    vi.stubEnv('GOOGLE_CALENDAR_ID', 'x')
    vi.stubEnv('GOOGLE_CALENDAR_API_KEY', 'x')
  })

  it('is that they are free, as long as none of the coming ones has a price', async () => {
    calendarWith('0', '')
    expect(new Set((await claims()).map(claim => claim.toLowerCase())).size).toBe(6)
  })

  it('is never that all are free when one of them costs money, not only the next', async () => {
    calendarWith('0', '50')
    expect(await claims()).toEqual([])
  })

  it('is told for the next one on the start page', async () => {
    calendarWith('50')
    expect(renderToStaticMarkup(await HomePage())).toContain('<strong>Kostar 50\u00a0kr.</strong>')
  })
})
