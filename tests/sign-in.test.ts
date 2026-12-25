import { createSign, generateKeyPairSync } from 'node:crypto'
import { NextRequest, type NextFetchEvent } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Clerk's real code reads the sign-ins here. Only its keys are made up. */
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const instances = {
  development: { host: 'happy-cat-1.clerk.accounts.dev', kind: 'test', cookie: '; __clerk_db_jwt=x' },
  production: { host: 'clerk.klivif.se', kind: 'live', cookie: '' },
}

const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString('base64url')
function signIn(host: string, madeOn?: string) {
  const now = Math.floor(Date.now() / 1000)
  // `cat` is the mark that Clerk gives a session, and nothing else that it signs.
  const token = `${encode({ alg: 'RS256', cat: 'cl_B7d4PD111AAA', typ: 'JWT', kid: host })}.${encode({
    azp: madeOn, iss: `https://${host}`, sub: 'user_1', sid: 'sess_1', sts: 'active', v: 2, iat: now - 5, nbf: now - 5, exp: now + 60,
  })}`
  return `${token}.${createSign('RSA-SHA256').update(token).sign(privateKey, 'base64url')}`
}

async function isLetThrough(madeOn: string | undefined, instance: keyof typeof instances) {
  const { host, kind, cookie } = instances[instance]
  vi.resetModules()
  vi.stubEnv('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY', `pk_${kind}_${btoa(`${host}$`)}`)
  vi.stubEnv('CLERK_SECRET_KEY', `sk_${kind}_x`)
  vi.stubGlobal('fetch', async () => Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: host, alg: 'RS256', use: 'sig' }] }))
  const { default: proxy } = await import('../proxy')
  const request = new NextRequest('https://x.example/api/admin/events', { headers: { cookie: `__session=${signIn(host, madeOn)}; __client_uat=1${cookie}` } })
  const response = await proxy(request, {} as NextFetchEvent)
  return response?.headers.get('x-middleware-request-x-clerk-auth-status') === 'signed-in'
}

const site = 'https://www.klivif.se'
const local = 'http://localhost:3000'
const preview = ['https://kliv-abc.vercel.app', 'https://kliv-git-redesign.vercel.app']
const strangers = ['https://klivif.se', 'https://other.klivif.se', 'https://www.klivif.se.example.com', 'https://other.vercel.app', 'http://localhost:4000', 'https://undefined', undefined]

beforeEach(() => {
  for (const name of ['NEXT_PUBLIC_SITE_URL', 'PORT', 'VERCEL_ENV', 'VERCEL_URL', 'VERCEL_BRANCH_URL']) vi.stubEnv(name, undefined)
})

describe.each(Object.keys(instances) as (keyof typeof instances)[])('a sign-in with the keys of a %s instance', instance => {
  it.each([
    ['the live site', { VERCEL_ENV: 'production' }, [site], [local, ...preview]],
    ['a preview', { VERCEL_ENV: 'preview' }, preview, [site, local]],
    ['a computer', {}, [site, local], preview],
  ])('is only good on %s when it was made there', async (_, host, own, others) => {
    // Vercel gives every deployment an address of its own, the live one too.
    if ('VERCEL_ENV' in host) for (const [name, value] of Object.entries({ ...host, VERCEL_URL: 'kliv-abc.vercel.app', VERCEL_BRANCH_URL: 'kliv-git-redesign.vercel.app' })) vi.stubEnv(name, value)
    for (const address of own) expect(await isLetThrough(address, instance), address).toBe(true)
    for (const address of [...others, ...strangers]) expect(await isLetThrough(address, instance), address).toBe(false)
  })
})
