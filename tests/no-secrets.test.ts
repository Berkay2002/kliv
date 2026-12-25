import { inspect } from 'node:util'
import { beforeEach, expect, it, vi } from 'vitest'

/** Runs every route while everything around it fails in the most talkative way, and reads the log and the answers. */
const jobs = vi.hoisted(() => [] as unknown[])
const talkative = vi.hoisted(() => (...args: unknown[]) => { throw Object.assign(new Error(`failed with ${JSON.stringify(args)}`), { args }) })

vi.mock('redis', () => ({
  createClient: (options: object) => new Proxy({}, {
    get: (_, name) => name === 'on' ? () => {} : name === 'then' ? undefined : name === 'connect' ? async () => {}
      : (...args: unknown[]) => talkative(name, options, 'visitor@example.com', ...args),
  }),
}))
vi.mock('nodemailer', () => ({ default: { createTransport: (options: object) => ({ use() { return this }, sendMail: async (mail: object) => talkative(options, mail), close() {} }) } }))
vi.mock('@/lib/share-image', () => ({ shareImage: async (words: object) => Response.json(words ?? {}) }))
vi.mock('next/cache', () => ({ revalidateTag: () => {} }))
vi.mock('next/server', async original => ({
  ...(await original<typeof import('next/server')>()),
  after: (work: () => unknown) => { jobs.push(Promise.resolve().then(work)) },
}))
vi.mock('@/lib/admin-auth', () => ({ requireAdminAuth: async () => null, requireAdminOrCron: async () => null, secretsMatch: () => true }))

const SETTINGS = ['GOOGLE_CALENDAR_ID', 'GOOGLE_CALENDAR_API_KEY', 'GOOGLE_SERVICE_ACCOUNT_EMAIL', 'GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY', 'REDIS_URL', 'EMAIL_HOST', 'EMAIL_USER', 'EMAIL_PASS']
const files = Object.entries(import.meta.glob<Record<string, unknown>>('/app/**/route.ts'))
const { privateKey } = (await import('node:crypto')).generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } })

const written: unknown[] = []
beforeEach(() => {
  vi.resetModules()
  written.length = 0
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method).mockImplementation((...args) => { written.push(args) })
  for (const name of SETTINGS) vi.stubEnv(name, `SECRET-${name}`)
  vi.stubEnv('NODE_ENV', 'production')
})

/** Every route once, with a body that all of them take. */
async function callAll() {
  const body = {
    id: 'x', send: true, token: 'SECRET-token', email: 'visitor@example.com', name: 'A', subject: 'membership', message: 'Hej',
    title: 'x', start: '2099-01-01', allDay: true, location: 'x', text: 'x',
  }
  for (const [file, load] of files) {
    const route = await load()
    for (const method of ['GET', 'POST', 'PUT', 'DELETE'].filter(method => method in route)) {
      const response = await (async () => (route[method] as (request: Request, context: object) => Promise<Response>)(
        new Request('https://example.com/x?id=x', { method, headers: { 'content-type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(body) }),
        { params: Promise.resolve({ id: 'x' }) },
      ))().catch(error => {
        // Only the drawn picture may throw, so that Next.js keeps the last one. It writes the error to the log.
        if (!file.endsWith('/dela.png/route.ts')) throw error
        return new Response(inspect(error, { depth: 10 }))
      })
      written.push(await response.text())
    }
  }
  // The pages show the error to Next.js, which writes all of it to the log.
  const { getActivities } = await import('@/lib/activities')
  written.push(await getActivities().catch(error => error))
  written.push(await Promise.allSettled(jobs.splice(0)))
}

const signIn = (url: string) => url.includes('/token')
it.each<[string, () => void]>([
  ['Google can’t be reached and the private key is not a key', () => vi.stubGlobal('fetch', async (...args: unknown[]) => talkative(...args))],
  ['Google signs us in and then fails', () => {
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY', privateKey)
    vi.stubGlobal('fetch', async (url: string, init: object) => signIn(url) ? Response.json({ access_token: 'SECRET-access' }) : talkative(url, init))
  }],
  ['Google answers with something that is not JSON', () => {
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY', privateKey)
    vi.stubGlobal('fetch', async () => new Response('SECRET'))
  }],
  ['Redis refuses every command', () => {
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY', privateKey)
    vi.stubGlobal('fetch', async () => Response.json({ access_token: 'x', items: [{ id: 'x', created: new Date().toISOString(), start: { date: '2099-01-01' } }] }))
  }],
])('writes no key, token or address when %s', async (_, arrange) => {
  arrange()
  await callAll()
  expect(written.length).toBeGreaterThan(10)
  expect(inspect(written, { depth: 10 })).not.toMatch(/SECRET|PRIVATE KEY|@example\.com/)
})

it('asks the real Google when the address of the stand-in is an empty line, and keeps the key out of the address', async () => {
  vi.stubEnv('GOOGLE_API_BASE', '')
  const google = vi.fn(async () => Response.json({ items: [] }))
  vi.stubGlobal('fetch', google)
  const { getActivities } = await import('@/lib/activities')
  expect(await getActivities()).toEqual([])
  const [url, init] = google.mock.calls[0] as unknown as [string, RequestInit]
  expect(url).toMatch(/^https:\/\/www\.googleapis\.com\/calendar\/v3\//)
  expect(url).not.toContain('SECRET-GOOGLE_CALENDAR_API_KEY')
  expect(init.headers).toEqual({ 'X-Goog-Api-Key': 'SECRET-GOOGLE_CALENDAR_API_KEY' })
})
