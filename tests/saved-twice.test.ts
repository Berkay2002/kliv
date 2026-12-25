import { generateKeyPairSync } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { createEvent } from '@/lib/google'

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } })
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

/** Google as it answers: an id is taken for ever, also when its event is removed. */
function google(calendar: Map<string, object>, status?: number) {
  vi.stubEnv('GOOGLE_CALENDAR_ID', 'kalender')
  vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL', 'robot@example.com')
  vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY', privateKey)
  vi.stubGlobal('fetch', async (url: string, { method, body }: { method: string; body: string }) => {
    if (url.includes('/token')) return Response.json({ access_token: 'x' })
    if (status) return new Response('', { status })
    const event = JSON.parse(body)
    const id = method === 'POST' ? event.id : url.split('/').at(-1)
    if (method === 'POST' && calendar.has(id)) return new Response('', { status: 409 })
    calendar.set(id, { ...calendar.get(id), ...event })
    return Response.json(calendar.get(id))
  })
}

it('makes one activity of two saves, with what was written last', async () => {
  const calendar = new Map<string, object>()
  google(calendar)
  await createEvent({ id: 'abc12', summary: 'Schack' })
  expect(await createEvent({ id: 'abc12', summary: 'Schack för alla' })).toMatchObject({ id: 'abc12', summary: 'Schack för alla' })
  expect(calendar.size).toBe(1)
})

it('brings back an activity that was removed in between', async () => {
  const calendar = new Map<string, object>([['abc12', { id: 'abc12', status: 'cancelled' }]])
  google(calendar)
  expect(await createEvent({ id: 'abc12', summary: 'Schack' })).toMatchObject({ status: 'confirmed', summary: 'Schack' })
})

it('does not hide other faults', async () => {
  google(new Map(), 403)
  await expect(createEvent({ id: 'abc12' })).rejects.toMatchObject({ status: 403 })
})
