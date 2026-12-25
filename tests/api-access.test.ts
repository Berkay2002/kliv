import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Finds every API route by itself, so a new route fails here until it either refuses callers without
 * rights or is added to PUBLIC with a reason.
 */
const PUBLIC = new Set([
  'GET /api/events', // the public calendar
  'POST /api/subscribers', // the newsletter form
])

const clerk = vi.hoisted(() => ({ auth: vi.fn(), currentUser: vi.fn() }))
const sideEffects = vi.hoisted(() => ({ redis: vi.fn(), mail: vi.fn(), google: vi.fn() }))

vi.mock('@clerk/nextjs/server', () => ({ ...clerk, clerkMiddleware: () => undefined, createRouteMatcher: () => undefined }))
vi.mock('redis', () => ({ createClient: () => ({ on() {}, connect: sideEffects.redis }) }))
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail: sideEffects.mail }) } }))
vi.mock('googleapis', () => ({ google: { auth: { JWT: sideEffects.google }, calendar: sideEffects.google } }))

type Handler = typeof fetch
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

const files = import.meta.glob<Record<string, unknown>>('/app/api/**/route.ts')
const handlers = (
  await Promise.all(
    Object.entries(files).map(async ([file, load]) => {
      const path = file.replace('/app', '').replace('/route.ts', '')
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
  vi.stubEnv('ADMIN_USER_EMAIL', 'admin@example.com')
  vi.stubEnv('CRON_SECRET', 'cron-secret')
  vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL', 'robot@example.com')
  vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY', 'not-a-key')
  vi.stubEnv('GOOGLE_CALENDAR_ID', 'calendar')
})

describe('API routes that need rights', () => {
  it('are found', () => expect(guarded.length).toBeGreaterThan(8))

  describe.each(callers)('refuse %s', (_, arrange) => {
    it.each(guarded)('$name', async ({ method, path, handler }) => {
      arrange()
      const response = await handler(
        new Request(`https://example.com${path}`, {
          method,
          headers: { authorization: 'Bearer wrong', 'X-Goog-Channel-Token': 'wrong', 'X-Goog-Resource-State': 'exists' },
          body: method === 'GET' ? undefined : JSON.stringify({ eventId: 'x', eventIds: ['x'], adminConfirmation: true }),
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
    expect(asksClerk.length).toBeGreaterThan(8)
    expect(asksClerk.filter(({ path }) => !covered(path)).map(({ name }) => name)).toEqual([])
    expect(['/', '/judo', '/api/events', '/api/subscribers'].filter(covered)).toEqual([])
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
