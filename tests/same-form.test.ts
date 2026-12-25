import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { emptyDatabase, everythingSaved, query } from './database'

const mocks = vi.hoisted(() => ({ sendMail: vi.fn() }))
vi.mock('pg', async () => (await import('./database')).pg)
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ use() { return this }, sendMail: mocks.sendMail }) } }))
const { POST } = await import('@/app/api/contact/route')

const trial = { name: 'Anna Ek', email: 'anna@example.com', subject: 'prova-judo', age: '8', message: '' }
const send = async (body: object = trial) =>
  (await POST(new Request('https://example.com/api/contact', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }))).status

beforeEach(async () => {
  vi.stubEnv('DATABASE_URL', 'postgresql://test')
  vi.stubEnv('EMAIL_HOST', 'smtp.test')
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.useFakeTimers()
  await emptyDatabase()
  mocks.sendMail.mockReset().mockResolvedValue({})
})
afterEach(() => { vi.useRealTimers() })

it('gives the club one mail when the same form comes twice, and says thank you both times', async () => {
  expect([await send(), await send({ ...trial, name: ' anna ek ' })]).toEqual([200, 200])
  expect(mocks.sendMail).toHaveBeenCalledTimes(1)
  await send({ ...trial, age: '10' })
  expect(mocks.sendMail).toHaveBeenCalledTimes(2)
})

it('sends it again after ten minutes', async () => {
  await send()
  vi.advanceTimersByTime(10 * 60 * 1000)
  await send()
  expect(mocks.sendMail).toHaveBeenCalledTimes(2)
})

it('sends the next try when the first one failed', async () => {
  mocks.sendMail.mockRejectedValueOnce(new Error('no server'))
  expect([await send(), await send()]).toEqual([503, 200])
  expect(mocks.sendMail).toHaveBeenCalledTimes(2)
})

it('never sends again what the mail server has got, although it never said yes', async () => {
  mocks.sendMail.mockImplementation(async mail => { mail.onHandedOver(); throw Object.assign(new Error('closed'), { code: 'ECONNECTION' }) })
  expect([await send(), await send()]).toEqual([504, 504])
  expect(mocks.sendMail).toHaveBeenCalledTimes(1)
})

it('sends the next try when the mail server got the mail and then said no', async () => {
  mocks.sendMail.mockImplementationOnce(async mail => { mail.onHandedOver(); throw Object.assign(new Error('later'), { responseCode: 451 }) })
  expect([await send(), await send()]).toEqual([503, 200])
})

it('lets the second wait for the first, and says that nobody knows when that takes too long', async () => {
  let accept = () => {}
  mocks.sendMail.mockReturnValue(new Promise<void>(resolve => { accept = resolve }))
  const both = [send(), send()]
  await vi.advanceTimersByTimeAsync(12_000)
  accept()
  await vi.advanceTimersByTimeAsync(1000)
  expect(await Promise.all(both)).toEqual([200, 200])

  mocks.sendMail.mockReturnValue(new Promise(() => {}))
  const late = [send({ ...trial, age: '9' }), send({ ...trial, age: '9' })]
  await vi.advanceTimersByTimeAsync(20_000)
  expect(await Promise.all(late)).toEqual([504, 504])
  expect(mocks.sendMail).toHaveBeenCalledTimes(2)
})

it('keeps nothing that can be read', async () => {
  await send()
  expect(await everythingSaved()).toContain('same:')
  expect(await everythingSaved()).not.toMatch(/anna|example\.com/i)
})

it('gives the club one mail when the database only wakes up after the first try', async () => {
  query.mockRejectedValueOnce(new Error('asleep'))
  expect([await send(), await send()]).toEqual([200, 200])
  expect(mocks.sendMail).toHaveBeenCalledTimes(1)
})

it('reaches the club without the database', async () => {
  vi.stubEnv('DATABASE_URL', '')
  expect(await send()).toBe(200)
  expect(mocks.sendMail).toHaveBeenCalledTimes(1)
})

it('leaves no code behind after the nightly job, as the privacy policy promises', async () => {
  await send()
  const { forgetOldMarks } = await import('@/lib/subscribers')
  await forgetOldMarks()
  expect(await everythingSaved()).toContain('same:') // Still needed.
  vi.advanceTimersByTime(60 * 60 * 1000)
  await forgetOldMarks()
  expect(await everythingSaved()).toBe('[[],[],[],[]]')
})
