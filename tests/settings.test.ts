import { readFileSync } from 'node:fs'
import { NextRequest, type NextFetchEvent } from 'next/server'
import { describe, expect, it, vi } from 'vitest'

/** .env.example promises that an empty line counts as missing, and that the public pages work without any of the settings. */
const names = [...readFileSync('.env.example', 'utf8').matchAll(/^(?:# )?([A-Z_]+)=/gm)].map(([, name]) => name)
const used: Record<string, string> = import.meta.glob(['/app/**/*.{ts,tsx}', '/lib/*.ts', '/components/*.tsx', '/config/*.ts', '/proxy.ts', '/next.config.js'], { query: '?raw', import: 'default', eager: true })

const mail = vi.hoisted(() => vi.fn())
const clerk = vi.hoisted(() => ({ userId: null as string | null }))
vi.mock('nodemailer', () => ({ default: { createTransport: (options: object) => ({ use() { return this }, sendMail: async (message: object) => { mail(options, message) } }) } }))
vi.mock('pg', () => ({ Client: class { constructor(private options: object) {} on() {} async connect() {} async end() {} async query() { return { rows: [{ count: `value of ${Object.values(this.options)}` }] } } } }))
vi.mock('next/font/google', () => ({ Familjen_Grotesk: () => ({}) }))
vi.mock('@clerk/nextjs/server', () => ({
  auth: async () => clerk,
  currentUser: async () => ({ primaryEmailAddress: { emailAddress: 'value-of-admin_user_email', verification: { status: 'verified' } } }),
}))

const { privateKey } = (await import('node:crypto')).generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } })
const values: Record<string, string> = {
  NEXT_PUBLIC_SITE_URL: 'https://site.example', GOOGLE_API_BASE: 'https://google.example', GOOGLE_WEBHOOK_URL: 'https://hook.example', GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: privateKey,
  EMAIL_PORT: '465',
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: `pk_test_${btoa('clerk.example$')}`, CLERK_SECRET_KEY: 'sk_test_x',
}

/** What the site does with its settings, as one text. An empty text and nothing at all are the same to the libraries that get them. */
async function behaviour(change: Record<string, string | undefined>): Promise<string> {
  vi.resetModules()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mail.mockClear()
  for (const name of names) vi.stubEnv(name, name in change ? change[name] : (values[name] ?? `value-of-${name}`))
  const google: unknown[] = []
  vi.stubGlobal('fetch', async (url: string, { headers, body }: RequestInit) => {
    google.push(url.replace(/time.*?&/g, ''), (headers as Record<string, string> | undefined)?.['X-Goog-Api-Key'], url.endsWith('/watch') && JSON.parse(String(body)).address)
    return Response.json({ access_token: 'x', items: [] })
  })
  const { getActivities, isAllowedImage } = await import('@/lib/activities')
  const { calendarWebhookToken, listEvents, watchCalendar } = await import('@/lib/google')
  const { isAuthorizedAdmin, requireAdminOrCron } = await import('@/lib/admin-auth')
  const { sendEmail } = await import('@/lib/email')
  const { countSubscribers } = await import('@/lib/subscribers')
  const { metadata } = await import('@/app/layout')
  const orError = (work: Promise<unknown>) => work.catch(error => String(error.message).slice(0, 80))
  clerk.userId = null
  const scheduledJob = await requireAdminOrCron(new Request('https://x.example', { headers: { authorization: 'Bearer value-of-CRON_SECRET' } }))
  clerk.userId = 'x'
  return JSON.stringify([
    await getActivities(), await orError(listEvents()), await orError(watchCalendar()), calendarWebhookToken(), google,
    await isAuthorizedAdmin(), scheduledJob?.status,
    await sendEmail({ to: 'a@example.com', subject: 'x', text: 'x' }), mail.mock.calls, await orError(countSubscribers()),
    (await import('../next.config.js')).default.images, isAllowedImage('https://res.cloudinary.com/value-of-NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME/image/upload/a.jpg'),
    (await import('@/app/admin/upload')).canUpload, metadata.metadataBase, metadata.verification,
  ], (_, value) => (value === '' ? undefined : value))
}

describe('a setting', () => {
  it('is always named in .env.example', () => {
    const read = new Set(Object.values(used).flatMap(code => [...code.matchAll(/process\.env\.([A-Z_]+)|setting\('([A-Z_]+)'\)/g)].map(([, a, b]) => a ?? b)))
    const fromTheHost = ['NODE_ENV', 'NEXT_PHASE', 'PORT', 'VERCEL', 'VERCEL_ENV', 'VERCEL_URL', 'VERCEL_BRANCH_URL']
    expect([...read].filter(name => !names.includes(name) && !fromTheHost.includes(name))).toEqual([])
  })

  it.each(names.filter(name => !name.includes('CLERK')))('%s is missing when its line is empty', async name => {
    const missing = await behaviour({ [name]: undefined })
    expect(await behaviour({ [name]: '' })).toBe(missing)
    // Otherwise this test wouldn't look at what the setting does.
    expect(await behaviour({})).not.toBe(missing)
  })

  it.each(names.filter(name => name.includes('CLERK')))('%s is missing when its line is empty', async name => {
    vi.doUnmock('@clerk/nextjs/server')
    const signIn = async (value: string | undefined) => {
      vi.resetModules()
      for (const other of names) vi.stubEnv(other, other === name ? value : values[other])
      const { default: proxy } = await import('../proxy')
      return (await proxy(new NextRequest('https://x.example/api/setup-calendar-watch'), {} as NextFetchEvent))?.status
    }
    await expect(signIn('')).rejects.toThrow(/@clerk\/nextjs: .*missing/i)
    await expect(signIn(undefined)).rejects.toThrow(/@clerk\/nextjs: .*missing/i)
    expect(await signIn(values[name])).toBe(200)
  })
})
