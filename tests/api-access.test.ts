import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Finds every API route by itself, so a new route fails here until it either refuses callers without
 * rights or is added to PUBLIC with a reason.
 */
const PUBLIC = new Set([
  'POST /api/contact', // the contact form, which only ever mails the club itself, a few times an hour per network
  'POST /api/subscribers', // the newsletter form, with the same kind of limit
  'POST /api/subscribers/unsubscribe', // the random token from the mail is the right (tests/newsletter.test.ts)
  'GET /api/subscribers/unsubscribe', // only leads to the form on /avsluta, and changes nothing
  'GET /aktivitet/[id]/kalender.ics', // the same facts as the public page, as a file for the visitor's calendar
  'GET /aktivitet/[id]/dela.png', // the same title, day and place as the public page, as a picture for shared links
  'GET /dela/[name]', // the titles of four public pages as pictures, drawn when the site is built
])

const clerk = vi.hoisted(() => ({ auth: vi.fn(), currentUser: vi.fn() }))
const sideEffects = vi.hoisted(() => ({ database: vi.fn(), mail: vi.fn(), google: vi.fn() }))

vi.mock('@clerk/nextjs/server', () => ({ ...clerk, clerkMiddleware: () => undefined }))
vi.mock('pg', () => ({ Client: class { on() {} connect = sideEffects.database; async end() {} } }))
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ use() { return this }, sendMail: sideEffects.mail }) } }))

type Handler = typeof fetch
const METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] as const

const files = import.meta.glob<Record<string, unknown>>('/app/**/route.{ts,tsx,js}')
const handlers = (
  await Promise.all(
    Object.entries(files).map(async ([file, load]) => {
      const path = file.replace('/app', '').replace(/\/route\.\w+$/, '')
      const route = await load()
      return METHODS.filter(method => method in route).map(method => ({
        name: `${method} ${path}`, method, path, file, handler: route[method] as Handler,
      }))
    }),
  )
).flat()
const guarded = handlers.filter(({ name }) => !PUBLIC.has(name))

const signedInAs = (emailAddress: string, status = 'verified') => {
  clerk.auth.mockResolvedValue({ userId: 'user_1' })
  clerk.currentUser.mockResolvedValue({ primaryEmailAddress: { emailAddress, verification: { status } } })
}

const callers: [string, () => void][] = [
  ['a visitor who is not signed in', () => clerk.auth.mockResolvedValue({ userId: null })],
  ['a signed-in user who is not the administrator', () => signedInAs('someone@example.com')],
  ['a user who claims the address without having verified it', () => signedInAs('admin@example.com', 'unverified')],
  ['anyone when Clerk fails', () => clerk.auth.mockRejectedValue(new Error('Clerk is down'))],
  ['anyone when no administrator is configured', () => { vi.stubEnv('ADMIN_USER_EMAIL', ''); signedInAs('') }],
]

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('fetch', sideEffects.google)
  vi.stubEnv('ADMIN_USER_EMAIL', 'admin@example.com')
  vi.stubEnv('CRON_SECRET', 'cron-secret')
  vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL', 'robot@example.com')
  vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY', 'not-a-key')
  vi.stubEnv('GOOGLE_CALENDAR_ID', 'calendar')
})

describe('API routes that need rights', () => {
  it('are found', () => expect(guarded.length).toBeGreaterThan(5))

  describe.each(callers)('refuse %s', (_, arrange) => {
    it.each(guarded)('$name', async ({ method, path, handler }) => {
      arrange()
      const response = await handler(
        new Request(`https://example.com${path}?id=x`, {
          method,
          headers: { authorization: 'Bearer wrong', 'X-Goog-Channel-Token': 'wrong', 'X-Goog-Resource-State': 'exists' },
          body: method === 'GET' || method === 'HEAD' ? undefined : JSON.stringify({ id: 'x', send: true }),
        }),
      )
      expect([401, 403]).toContain(response.status)
      for (const effect of Object.values(sideEffects)) expect(effect).not.toHaveBeenCalled()
    })
  })

  it('all run behind Clerk in proxy.ts when they ask who is signed in', async () => {
    const { config } = await import('../proxy')
    const covered = (path: string) =>
      config.matcher.some(rule => (rule.endsWith('/:path*') ? path.startsWith(rule.slice(0, -7)) : path === rule))
    const asksClerk = guarded.filter(({ file }) => /requireAdmin(Auth|OrCron)/.test(readFileSync(`.${file}`, 'utf8')))
    expect(asksClerk.length).toBeGreaterThan(4)
    expect(asksClerk.filter(({ path }) => !covered(path)).map(({ name }) => name)).toEqual([])
    expect(['/', '/judo', '/api/contact', '/api/subscribers'].filter(covered)).toEqual([])
  })
})

describe('callers with rights', () => {
  it('let the administrator past the check', async () => {
    signedInAs('Admin@example.com')
    const { requireAdminAuth } = await import('@/lib/admin-auth')
    expect(await requireAdminAuth()).toBeNull()
  })

  it('let the scheduled job past the check', async () => {
    const { requireAdminOrCron } = await import('@/lib/admin-auth')
    expect(await requireAdminOrCron(new Request('https://example.com', { headers: { authorization: 'Bearer cron-secret' } }))).toBeNull()
  })
})

describe('the page /admin', () => {
  it('sends a visitor who is not signed in to the sign-in page', async () => {
    const protect = vi.fn().mockRejectedValue(new Error('to the sign-in page'))
    Object.assign(clerk.auth, { protect })
    const { default: AdminPage } = await import('@/app/admin/page')
    await expect(AdminPage()).rejects.toThrow('to the sign-in page')
  })
})
