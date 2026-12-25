import { createServer, type Socket } from 'node:net'
import { inspect } from 'node:util'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HONEYPOT } from '@/lib/honeypot'

const subscribe = async (body: string) => {
  vi.resetModules()
  const { POST } = await import('@/app/api/subscribers/route')
  return POST(new Request('https://example.com/api/subscribers', { method: 'POST', body, headers: { 'content-type': 'application/json' } }))
}

afterEach(() => vi.unstubAllEnvs())

describe('POST /api/subscribers', () => {
  it.each(['', '{}', '{"email":5}', '{"email":"a@b"}', '{"email":"a b@c.se"}', '{"email":"<a>@c.se"}',
    '{"email":"a,b@c.se"}', '{"email":"a;b@c.se"}', '{"email":"a(b)@c.se"}'])(
    'refuses %s', async body => expect((await subscribe(body)).status).toBe(400),
  )

  it('leads to the thank-you page without JavaScript', async () => {
    const { POST } = await import('@/app/api/subscribers/route')
    // A filled trap gets the same answer as a saved address, and needs no Redis.
    const body = new URLSearchParams({ email: 'a@example.com', [HONEYPOT]: 'x' })
    const response = await POST(new Request('https://example.com/api/subscribers', { method: 'POST', body }))
    expect([response.status, response.headers.get('location')]).toEqual([303, '/tack?svar=200'])
  })

  it('answers at once when Redis is not configured or refuses the connection', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubEnv('REDIS_URL', '')
    expect((await subscribe('{"email":"a@example.com"}')).status).toBe(503)
    vi.stubEnv('REDIS_URL', 'redis://127.0.0.1:1')
    expect((await subscribe('{"email":"a@example.com"}')).status).toBe(503)
  })

  it('answers, and keeps the password out of the log, when the address of Redis is mistyped', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubEnv('REDIS_URL', 'redis-cli -u redis://default:hunter2@redis.example:6379')
    expect((await subscribe('{"email":"a@example.com"}')).status).toBe(503)
    const { countSubscribers } = await import('@/lib/subscribers')
    const error = await countSubscribers().catch(reason => reason)
    expect(error.message).toContain('REDIS_URL')
    expect(inspect([error, log.mock.calls])).not.toContain('hunter2')
  })

  it('gives up within a few seconds when Redis accepts the connection but never answers', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const sockets: Socket[] = []
    const silent = createServer(socket => { sockets.push(socket) })
    await new Promise<void>(resolve => silent.listen(0, '127.0.0.1', resolve))
    const address = silent.address()
    if (!address || typeof address === 'string') throw new Error('no port')
    vi.stubEnv('REDIS_URL', `redis://127.0.0.1:${address.port}`)

    const started = Date.now()
    const response = await subscribe('{"email":"a@example.com"}')
    expect(response.status).toBe(503)
    expect(Date.now() - started).toBeLessThan(5000)

    sockets.forEach(socket => socket.destroy())
    silent.close()
  }, 10_000)
})
