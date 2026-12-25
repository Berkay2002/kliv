import { generateKeyPairSync } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { holidays } from '@/config/holidays'

const sendMail = vi.hoisted(() => vi.fn())
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ use() { return this }, sendMail }) } }))

const later = vi.hoisted(() => [] as unknown[])
vi.mock('next/server', async original => ({
  ...(await original<typeof import('next/server')>()),
  after: (work: () => unknown) => { later.push(work()) },
}))

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } })
const google = vi.fn()

const renew = async () => {
  vi.resetModules() // The settings are read when the modules load.
  const { GET } = await import('@/app/api/setup-calendar-watch/route')
  return GET(new Request('https://example.com/api/setup-calendar-watch', { headers: { authorization: 'Bearer cron-secret' } }))
}
/** What Google was asked to call. */
const watch = () => JSON.parse(google.mock.calls.find(([url]) => String(url).endsWith('/watch'))![1].body)

beforeEach(() => {
  vi.unstubAllEnvs()
  for (const [name, value] of Object.entries({
    CRON_SECRET: 'cron-secret', GOOGLE_CALENDAR_ID: 'calendar', GOOGLE_SERVICE_ACCOUNT_EMAIL: 'robot@example.com',
    GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: privateKey, GOOGLE_WEBHOOK_URL: '', EMAIL_HOST: 'smtp.test', NEXT_PUBLIC_SITE_URL: 'https://www.klivif.se',
  })) vi.stubEnv(name, value)
  google.mockReset().mockImplementation(async (url: string) => Response.json(url.includes('token') ? { access_token: 'x' } : { expiration: '1' }))
  sendMail.mockReset().mockResolvedValue({})
  vi.stubGlobal('fetch', google)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('the calendar watch', () => {
  it.each([
    ['our own address when no other is set', '', 'https://www.klivif.se', 'https://www.klivif.se/api/google-calendar-webhook'],
    // Google doesn't follow the redirect that a double slash gives.
    ['one slash when the site is set with a slash at the end', '', 'https://www.klivif.se/', 'https://www.klivif.se/api/google-calendar-webhook'],
    ['the live site when no address is set', '', '', 'https://www.klivif.se/api/google-calendar-webhook'],
    ['the other address when there is one', 'https://test.example/hook', 'https://www.klivif.se', 'https://test.example/hook'],
  ])('calls %s', async (_, webhook, site, address) => {
    vi.stubEnv('GOOGLE_WEBHOOK_URL', webhook)
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', site)
    expect((await renew()).status).toBe(200)
    expect(watch()).toMatchObject({ address, type: 'web_hook', token: expect.stringMatching(/^[0-9a-f]{64}$/) })
  })
  it.each<[string, () => unknown, string]>([
    ['refuses', () => new Response('{"error":"private"}', { status: 403 }), 'Google answered 403.'],
    ['is silent', () => { throw new Error('secret detail') }, 'No answer'],
  ])('mails the club once when Google %s, without private details', async (_, answer, reason) => {
    google.mockImplementation(async () => answer())
    expect((await renew()).status).toBe(502)
    expect(sendMail).toHaveBeenCalledOnce()
    const { to, text } = sendMail.mock.calls[0][0]
    expect(to.address).toBe('kontakt@klivif.se')
    expect(text).toContain(reason)
    expect(text).not.toMatch(/private"|secret detail|robot@|PRIVATE KEY-/)
  })

  it('mails nobody when it is renewed, and answers when the mail fails too', async () => {
    await renew()
    expect(sendMail).not.toHaveBeenCalled()
    google.mockRejectedValue(new Error('offline'))
    sendMail.mockRejectedValue(new Error('no server'))
    expect((await renew()).status).toBe(502)
  })
})

describe('the list of school holidays', () => {
  afterEach(() => { vi.useRealTimers() })

  // The mail is what reminds someone. This test follows the list, so it never fails because time has passed.
  it.each([
    ['is long enough', -5, 1, 0],
    ['soon runs out', -2, 1, 1],
    ['has run out', 9, 1, 1],
    ['soon runs out, but the club was told on the first', -2, 4, 0],
  ])('that %s (%i months from the last one, day %i) gives %i mails', async (_, months, day, mails) => {
    const [year, month] = holidays.at(-1)!.start.split('-').map(Number)
    vi.useFakeTimers({ now: Date.UTC(year, month - 1 + months, day, 4), toFake: ['Date'] })
    expect((await renew()).status).toBe(200)
    expect(sendMail).toHaveBeenCalledTimes(mails)
    if (mails) expect(sendMail.mock.calls[0][0]).toMatchObject({ to: { address: 'kontakt@klivif.se' }, text: expect.stringContaining('config/holidays.ts') })
  })
})
