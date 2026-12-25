import { inspect } from 'node:util'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createFakeRedis } from './fake-redis'

const mocks = vi.hoisted(() => ({ sendMail: vi.fn(), redis: { current: null as unknown } }))
vi.mock('redis', () => ({ createClient: () => mocks.redis.current }))
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ use() { return this }, sendMail: mocks.sendMail }) } }))
const redis = createFakeRedis()
mocks.redis.current = redis
const { POST } = await import('@/app/api/contact/route')

const trial = { name: 'Anna Ek', email: 'anna@example.com', subject: 'prova-judo', age: '8', message: '' }
const send = async (body: object = trial) =>
  (await POST(new Request('https://example.com/api/contact', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }))).status

beforeEach(() => {
  vi.stubEnv('REDIS_URL', 'redis://test')
  vi.stubEnv('EMAIL_HOST', 'smtp.test')
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.useFakeTimers()
  redis.reset()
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
  const set = vi.fn(redis.set)
  mocks.redis.current = Object.assign(redis, { set })
  await send()
  expect(set).toHaveBeenCalled()
  expect(inspect(set.mock.calls)).not.toMatch(/anna|example\.com/i)
})

it('reaches the club without Redis', async () => {
  vi.stubEnv('REDIS_URL', '')
  expect(await send()).toBe(200)
  expect(mocks.sendMail).toHaveBeenCalledTimes(1)
})
