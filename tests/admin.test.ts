import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Picture } from '@/app/admin/ActivityForm'
import { emptyDraft, formatWhen, fromDraft, isSame, toDraft, toPreview } from '@/app/admin/draft'
import type { Activity } from '@/lib/activities'
import { dayOf, shiftDay } from '@/lib/activity-dates'

const createEvent = vi.hoisted(() => vi.fn())
vi.mock('@/lib/google', async original => ({ ...(await original<object>()), createEvent }))
vi.mock('@/lib/admin-auth', () => ({ requireAdminAuth: async () => null }))
vi.mock('next/cache', () => ({ revalidatePath: () => {}, revalidateTag: () => {} }))
vi.mock('next/server', async original => ({ ...(await original<object>()), after: (work: () => unknown) => { work() } }))

const rest = { title: 'Schack', location: 'Hallen', age: '7-12', price: '0', signup: 'no', text: 'Kom.', image: '', linkText: '', link: '' }
const activity = (start: string, end: string, allDay = false): Activity => ({ id: 'x', ...rest, start, end, allDay })

describe('the form of an activity', () => {
  it.each([
    ['one whole day', activity('2027-03-01', '2027-03-01', true), { start: '2027-03-01', end: '', startTime: '' }, ['2027-03-01', '2027-03-01']],
    ['several whole days', activity('2027-03-01', '2027-03-05', true), { start: '2027-03-01', end: '2027-03-05' }, ['2027-03-01', '2027-03-05']],
    ['times, given in another time zone', activity('2027-06-14T09:00:00Z', '2027-06-14T13:30:00Z'), { start: '2027-06-14', startTime: '11:00', end: '', endTime: '15:30' }, ['2027-06-14T11:00:00', '2027-06-14T15:30:00']],
    ['winter time', activity('2027-01-14T11:00:00+01:00', '2027-01-15T12:00:00+01:00'), { startTime: '11:00', end: '2027-01-15', endTime: '12:00' }, ['2027-01-14T11:00:00', '2027-01-15T12:00:00']],
    ['no end', activity('2027-06-14T11:00:00+02:00', '2027-06-14T11:00:00+02:00'), { startTime: '11:00', end: '', endTime: '' }, ['2027-06-14T11:00:00', '']],
  ])('shows and gives back %s', (_, given, fields, [start, end]) => {
    const draft = toDraft(given)
    expect(draft).toMatchObject({ ...rest, ...fields })
    expect(fromDraft(draft)).toEqual({ ...rest, allDay: given.allDay, start, end })
    // What the preview says is what the calendar will say.
    expect(formatWhen(toPreview(draft)!)).toBe(formatWhen(given))
  })

  it('has no preview until the days and times make sense', () => {
    const day = { ...emptyDraft, start: '2027-03-01' }
    expect(toPreview(emptyDraft)).toBeNull()
    expect(toPreview(day)).toBeNull()
    expect(toPreview({ ...day, startTime: '10:00', endTime: '09:00' })).toBeNull()
    expect(toPreview({ ...day, startTime: '10:00', end: '2027-03-02' })).toBeNull()
    expect(toPreview({ ...day, allDay: 'on' })).toMatchObject({ start: '2027-03-01', end: '2027-03-01' })
  })

  it('makes one line of a place that is written on several', () => {
    expect(fromDraft({ ...emptyDraft, location: 'Hallen,\nGatan 1\n' }).location).toBe('Hallen, Gatan 1')
  })

  it('knows what is already saved', () => {
    const saved = toDraft(activity('2027-06-14T09:00:00Z', '2027-06-14T13:30:00Z'))
    expect(isSame({ ...saved, end: saved.start, text: ' Kom.\n', age: '7 – 12 år', price: 'gratis' }, saved)).toBe(true)
    for (const change of [{ title: 'Go' }, { start: '2027-06-13' }, { endTime: '' }, { allDay: 'on' }, { image: '/images/a.webp' }, { age: '' }, { price: '50' }, { signup: '' }, { linkText: 'Mer' }]) {
      expect(isSame({ ...saved, ...change }, saved)).toBe(false)
    }
    expect(isSame({ ...emptyDraft }, emptyDraft)).toBe(true)
  })

  it('takes a date that is typed key by key', () => {
    // What Chromium's date field gives after each key of 05 01 2027.
    const keys = ['', '', '', '', '0002-05-01', '0020-05-01', '0202-05-01', '2027-05-01']
    for (const allDay of ['', 'on']) {
      const read = (dates: object) => toPreview({ ...emptyDraft, allDay, startTime: '10:00', endTime: '11:00', ...dates })?.start.slice(0, 10)
      expect(keys.map(start => read({ start }))).toEqual([...Array(7), '2027-05-01'])
      expect(keys.map(end => read({ start: '2027-05-01', end }))).toEqual([...Array(4).fill('2027-05-01'), ...Array(3), '2027-05-01'])
    }
    // Years with six digits, and times without minutes.
    expect(toPreview({ ...emptyDraft, start: '20270-05-01', startTime: '10:00' })).toBeNull()
    expect(toPreview({ ...emptyDraft, start: '2027-05-01', startTime: '1' })).toBeNull()
  })

  it('names the year only when it is another one', () => {
    const one = activity('2027-03-01T10:00:00+01:00', '2027-03-01T15:00:00+01:00')
    expect(formatWhen(one, new Date('2026-12-25'))).toBe('måndag 1 mars 2027, 10.00–15.00')
    expect(formatWhen(one, new Date('2027-02-01'))).toBe('måndag 1 mars, 10.00–15.00')
  })
})

describe('the pictures', () => {
  // The repo has no browser for tests, so this calls what the browser would call.
  it.each(['/images/events/hostlov.webp', ''])('tells the form that "%s" is chosen', src => {
    const onChoose = vi.fn()
    const [input] = Picture({ name: 'Bild', src, isChosen: false, onChoose }).props.children
    expect(input.props).toMatchObject({ type: 'radio', value: src, checked: false })
    input.props.onChange()
    expect(onChoose).toHaveBeenCalledWith(src)
  })
})

describe('saving an activity', () => {
  const fetch = vi.fn(async (url: string) => new Response(url))
  beforeEach(() => {
    createEvent.mockReset().mockResolvedValue({ id: 'ny1' })
    vi.stubGlobal('fetch', fetch.mockClear())
  })
  afterAll(() => { vi.unstubAllGlobals() })
  const soon = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)
  const id = 'a1'.repeat(16)
  const save = async (fields: object) => {
    const { POST } = await import('@/app/api/admin/events/route')
    const response = await POST(new Request('https://example.com', { method: 'POST', body: JSON.stringify({ id, ...rest, allDay: true, start: soon, ...fields }) }))
    const { errors = {} } = await response.json()
    expect(createEvent).toHaveBeenCalledTimes(response.ok ? 1 : 0)
    return errors
  }

  it('works without an end', async () => expect(await save({})).toEqual({}))
  it('opens the pages that show it, so that nobody meets the old ones', async () => {
    await save({})
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/', '/lovaktiviteter', '/aktivitet/ny1'].map(path => `https://example.com${path}`))
  })
  it('gives the calendar the id that the browser chose, and refuses one that Google would', async () => {
    await save({})
    expect(createEvent.mock.calls[0][0].id).toBe(id)
    createEvent.mockClear()
    await save({ id: '' })
    await save({ id: 'schack' })
  })
  it('asks only for the start when that is missing', async () => expect(Object.keys(await save({ start: '' }))).toEqual(['start']))
  it('puts each message about a day or a time at its own field', async () => {
    const at = async (start: string, end = '') => Object.keys(await save({ allDay: false, start, end }))
    expect(await at(`${soon}T:00`)).toEqual(['startTime'])
    expect(await at('T10:00:00')).toEqual(['start'])
    expect(await at('T:00')).toEqual(['start', 'startTime'])
    expect(await at('T:00', 'T14:00:00')).toEqual(['start', 'startTime'])
    expect(await at(`${soon}T10:00:00`, `${soon}T:00`)).toEqual(['endTime'])
    expect(await at(`${soon}T10:00:00`, `${soon}T09:00:00`)).toEqual(['endTime'])
    expect(await at(`${soon}T10:00:00`, `${shiftDay(soon, -1)}T12:00:00`)).toEqual(['end'])
    expect(await at(`${soon}T10:00:00Tx`)).toEqual(['startTime'])
    const today = dayOf(new Date().toISOString())
    expect(await at(`${today}T00:00:00`)).toEqual(['startTime'])
    expect(await at(`${today}T00:00:00`, `${today}T00:00:00`)).toEqual(['startTime'])
    expect(Object.keys(await save({ start: `${soon}T10:00:00` }))).toEqual(['start'])
  })
  it('refuses what has already been, which nobody would ever see', async () => {
    expect(Object.keys(await save({ start: '2020-03-01' }))).toEqual(['start'])
    expect(Object.keys(await save({ start: '2020-03-01', end: '2020-03-04' }))).toEqual(['end'])
    expect(Object.keys(await save({ allDay: false, start: '2020-03-01T10:00:00' }))).toEqual(['start'])
  })
  it('refuses a year that is only half typed', async () => {
    expect(Object.keys(await save({ start: '0202-03-01', end: soon }))).toEqual(['start'])
    expect(Object.keys(await save({ allDay: false, start: '0202-03-01T10:00:00', end: `${soon}T10:00:00` }))).toEqual(['start'])
  })
  it('refuses a day that the list never reaches, and a day that does not exist', async () => {
    const [near, far] = [729, 730].map(days => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10))
    expect(await save({ start: far })).toEqual({ start: 'Välj en dag inom två år från i dag.' })
    expect(await save({ allDay: false, start: '9999-03-01T10:00:00' })).toEqual({ start: 'Välj en dag inom två år från i dag.' })
    expect(await save({ start: near, end: '2072-03-01' })).toEqual({ end: 'Välj en dag inom två år från i dag.' })
    const february = `${new Date().getUTCFullYear() + 1}-02-30`
    expect(Object.keys(await save({ start: february }))).toEqual(['start'])
    expect(Object.keys(await save({ allDay: false, start: `${february}T10:00:00` }))).toEqual(['start'])
    expect(await save({ start: near })).toEqual({})
  })
  it('takes what has begun but is not over', async () => expect(await save({ start: '2020-03-01', end: soon })).toEqual({}))
  it('says which fact it can’t read, and saves the others', async () => {
    expect(Object.keys(await save({ age: 'från sju', price: '50 per dag', signup: '' }))).toEqual(['age', 'price'])
    expect(await save({ age: '7 – 12 år', price: '50 kr', signup: 'yes' })).toEqual({})
    expect(createEvent.mock.calls[0][0].description).toBe('age: 7-12\nprice: 50\nsignup: yes\ncontent: Kom.')
  })
  it('refuses a button without a link, which would disappear', async () => expect(Object.keys(await save({ linkText: 'Anmäl dig' }))).toEqual(['link']))
})
