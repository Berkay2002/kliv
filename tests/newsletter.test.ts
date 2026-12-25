import { generateKeyPairSync } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { formTexts } from '@/config/content'
import { createFakeRedis } from './fake-redis'

const mocks = vi.hoisted(() => ({ sendMail: vi.fn(), redis: { current: null as unknown }, after: [] as Promise<unknown>[] }))
vi.mock('redis', () => ({ createClient: () => mocks.redis.current }))
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ use() { return this }, sendMail: mocks.sendMail, close() {} }) } }))
vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }))
vi.mock('next/server', async original => ({
  ...(await original<typeof import('next/server')>()),
  after: (work: () => Promise<unknown>) => { mocks.after.push(work()) },
}))
vi.mock('@clerk/nextjs/server', () => ({
  auth: async () => ({ userId: 'user_1' }),
  currentUser: async () => ({ primaryEmailAddress: { emailAddress: 'admin@example.com', verification: { status: 'verified' } } }),
}))

const redis = createFakeRedis()
mocks.redis.current = redis
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } })
vi.stubEnv('REDIS_URL', 'redis://test')
vi.stubEnv('EMAIL_HOST', 'smtp.test')
vi.stubEnv('ADMIN_USER_EMAIL', 'admin@example.com')
vi.stubEnv('GOOGLE_CALENDAR_ID', 'calendar')
vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL', 'robot@example.com')
vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY', privateKey)

const event = {
  id: 'sportlov', summary: 'Prova <b>judo</b>', created: new Date().toISOString(), location: 'Kärsbyhallen',
  description: 'content: Ta med vattenflaska.', start: { date: '2099-03-01' }, end: { date: '2099-03-06' },
}
const calendar = { events: [event], works: true }
vi.stubGlobal('fetch', vi.fn(async (url: string | URL) =>
  !calendar.works ? new Response('', { status: 500 }) : Response.json(String(url).includes('token') ? { access_token: 'x' } : { items: calendar.events })))

const { POST: notify } = await import('@/app/api/admin/notify/route')
const { GET: overview } = await import('@/app/api/admin/events/route')
const { POST: webhook } = await import('@/app/api/google-calendar-webhook/route')
const { POST: contact } = await import('@/app/api/contact/route')
const { POST: signUp } = await import('@/app/api/subscribers/route')
const { GET: openLink, POST: unsubscribe } = await import('@/app/api/subscribers/unsubscribe/route')
const { calendarWebhookToken } = await import('@/lib/google')
const { addSubscriber, countSubscribers, getPendingEventIds, getSubscribers, unsubscribe: unsubscribeToken } = await import('@/lib/subscribers')

const post = (body: unknown, headers = {}) =>
  new Request('https://example.com/api', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } })
const calendarChanged = async (state = 'exists') => {
  const response = await webhook(post({}, { 'X-Goog-Channel-Token': calendarWebhookToken(), 'X-Goog-Resource-State': state }))
  await Promise.all(mocks.after.splice(0))
  return response
}

beforeEach(async () => {
  redis.reset()
  Object.assign(calendar, { events: [event], works: true })
  mocks.sendMail.mockReset().mockResolvedValue({})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  await addSubscriber('a@example.com')
  await addSubscriber('b@example.com')
})

describe('a new event in the calendar', () => {
  it('waits for the administrator, who is told once', async () => {
    await calendarChanged()
    await calendarChanged()
    expect([...(await getPendingEventIds())]).toEqual(['sportlov'])
    expect(mocks.sendMail).toHaveBeenCalledOnce()
    expect(mocks.sendMail.mock.calls[0][0].to.address).toBe('kontakt@klivif.se')
  })

  it('is told to the club later, once, when the mail server was down', async () => {
    mocks.sendMail.mockRejectedValue(new Error('no server'))
    await calendarChanged()
    mocks.sendMail.mockReset().mockImplementation(() => new Promise(resolve => setTimeout(resolve, 20, {})))
    calendar.events = [event, { ...event, id: 'pask', summary: 'Schack' }]
    // Google often calls several times for one change. A new watch, from the scheduled job, gives a call too.
    await Promise.all([calendarChanged(), calendarChanged('sync'), calendarChanged()])
    await calendarChanged()
    expect(mocks.sendMail).toHaveBeenCalledOnce()
    const { subject, text } = mocks.sendMail.mock.calls[0][0]
    expect([subject, text]).toEqual(['2 nya aktiviteter väntar på dig', expect.stringContaining('– Prova <b>judo</b>\n– Schack\n')])
  })

  it('is told also when it comes while the mail about another one is on its way', async () => {
    let arrive = () => {}
    mocks.sendMail.mockImplementationOnce(() => new Promise(resolve => { arrive = () => resolve({}) }))
    const first = calendarChanged()
    await vi.waitFor(() => expect(mocks.sendMail).toHaveBeenCalledOnce())
    calendar.events = [event, { ...event, id: 'pask', summary: 'Schack' }]
    await calendarChanged()
    arrive()
    await first
    expect(mocks.sendMail.mock.calls.map(([mail]) => mail.text.split('\n')[0])).toEqual(['– Prova <b>judo</b>', '– Schack'])
  })

  it('is not told when the club has decided already', async () => {
    mocks.sendMail.mockRejectedValue(new Error('no server'))
    await calendarChanged()
    await notify(post({ id: 'sportlov', send: false }))
    mocks.sendMail.mockReset().mockResolvedValue({})
    await calendarChanged()
    expect(mocks.sendMail).not.toHaveBeenCalled()
  })

  it('is mailed once to everyone, even after a double click and a new call from Google', async () => {
    await calendarChanged()
    mocks.sendMail.mockClear()
    const answers = await Promise.all([notify(post({ id: 'sportlov', send: true })), notify(post({ id: 'sportlov', send: true }))])
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409])
    await calendarChanged()
    expect(await getPendingEventIds()).toEqual(new Set())
    expect(mocks.sendMail.mock.calls.map(([mail]) => mail.to.address).sort()).toEqual(['a@example.com', 'b@example.com'])
  })

  it('is told with the same facts as on the page, and only those that are filled in', async () => {
    const mailAbout = async (description: string) => {
      calendar.events = [{ ...event, description }]
      await calendarChanged()
      mocks.sendMail.mockClear()
      await notify(post({ id: 'sportlov', send: true }))
      return mocks.sendMail.mock.calls[0][0]
    }
    const paid = await mailAbout('age: 7-12\nprice: 50\ncontent: Kom!')
    for (const body of [paid.text, paid.html]) expect(body).toContain('7–12\u00a0år. Kostar 50\u00a0kr.')
    // No time in the calendar isn't an answer about the hours.
    expect(paid.text).toContain('Dag: 1–5 mars')
    expect(paid.text).not.toMatch(/Tid:|hela dagen/i)
    redis.reset()
    await addSubscriber('a@example.com')
    expect((await mailAbout('content: Kostar 50. Ledarna är 16-20 år.')).text).not.toMatch(/Gratis|Kostar 50\u00a0kr|–20/)
  })

  it('keeps waiting when no mail could be sent', async () => {
    await calendarChanged()
    mocks.sendMail.mockRejectedValue(new Error('no server'))
    expect((await notify(post({ id: 'sportlov', send: true }))).status).toBe(502)
    expect((await getPendingEventIds()).has('sportlov')).toBe(true)
  })

  it('reaches those who are left on the next try, and nobody twice', async () => {
    await calendarChanged()
    mocks.sendMail.mockReset().mockImplementation(async ({ to }) => { if (to.address.startsWith('b')) throw new Error('timeout') })
    expect((await notify(post({ id: 'sportlov', send: true }))).status).toBe(502)
    mocks.sendMail.mockReset().mockResolvedValue({})
    expect((await notify(post({ id: 'sportlov', send: true }))).status).toBe(200)
    expect(mocks.sendMail.mock.calls.map(([mail]) => mail.to.address)).toEqual(['b@example.com'])
  })

  const goSilent = async (mail: { onHandedOver: () => void }) => { mail.onHandedOver(); throw new Error('closed') }

  it('is not mailed again to someone whose mail the server took without a yes, and the administrator hears about it', async () => {
    await calendarChanged()
    mocks.sendMail.mockReset().mockImplementation(async mail => { if (mail.to.address.startsWith('b')) await goSilent(mail) })
    const answer = await notify(post({ id: 'sportlov', send: true }))
    expect([answer.status, (await answer.json()).error]).toEqual([409, expect.stringMatching(/^1 fick mejlet\. Mejlservern svarade inte om 1 mejl/)])
    expect((await notify(post({ id: 'sportlov', send: true }))).status).toBe(409)
    expect(mocks.sendMail).toHaveBeenCalledTimes(2)
  })

  it('stops after the first group when the server goes silent, and goes on with the others on the next try', async () => {
    for (const n of [1, 2, 3, 4, 5]) await addSubscriber(`c${n}@example.com`)
    await calendarChanged()
    mocks.sendMail.mockReset().mockImplementation(goSilent)
    const answer = await notify(post({ id: 'sportlov', send: true }))
    expect(await answer.json()).toMatchObject({ mailed: 5, total: 7, error: expect.stringContaining('0 fick mejlet nu. Mejlservern svarade inte om 5 mejl.') })
    expect(mocks.sendMail).toHaveBeenCalledTimes(5)
    mocks.sendMail.mockResolvedValue({})
    expect(await (await notify(post({ id: 'sportlov', send: true }))).json()).toEqual({ sent: 2, total: 7 })
    expect(new Set(mocks.sendMail.mock.calls.map(([mail]) => mail.to.address)).size).toBe(7)
  })

  it('keeps waiting when the server refuses someone, until the administrator is content', async () => {
    await calendarChanged()
    const seen = async () => (await (await overview()).json())
    expect(await seen()).toMatchObject({ subscribers: 2, activities: [{ pending: true, mailed: 0 }] })
    mocks.sendMail.mockReset().mockImplementation(async ({ to }) => {
      if (to.address.startsWith('b')) throw Object.assign(new Error('daily limit'), { command: 'RCPT TO', responseCode: 550 })
    })
    const answer = await notify(post({ id: 'sportlov', send: true }))
    expect(answer.status).toBe(502)
    expect(await answer.json()).toMatchObject({ mailed: 1, total: 2 })
    expect((await getPendingEventIds()).has('sportlov')).toBe(true)
    expect(await seen()).toMatchObject({ subscribers: 2, activities: [{ pending: true, mailed: 1 }] })
    // Someone who got the mail and then left isn't counted.
    const { token } = (await getSubscribers()).find(({ email }) => email.startsWith('a'))!
    await unsubscribeToken(token)
    expect(await seen()).toMatchObject({ subscribers: 1, activities: [{ pending: true, mailed: 0 }] })
    expect((await notify(post({ id: 'sportlov', send: false }))).status).toBe(200)
    expect(await getPendingEventIds()).toEqual(new Set())
  })

  it('keeps waiting when the mail server refuses everyone', async () => {
    await calendarChanged()
    mocks.sendMail.mockReset().mockRejectedValue(Object.assign(new Error('refused'), { command: 'RCPT TO', responseCode: 554 }))
    expect((await notify(post({ id: 'sportlov', send: true }))).status).toBe(502)
    mocks.sendMail.mockReset().mockResolvedValue({})
    expect(await (await notify(post({ id: 'sportlov', send: true }))).json()).toEqual({ sent: 2, total: 2 })
  })

  it('gets past a whole group of addresses that the server says no to for now', async () => {
    for (const n of [1, 2, 3, 4, 5, 6]) await addSubscriber(`c${n}@example.com`)
    await calendarChanged()
    mocks.sendMail.mockReset().mockImplementation(async ({ to }) => {
      if (/^[ab]|^c[1-3]/.test(to.address)) throw Object.assign(new Error('domain not found'), { command: 'RCPT TO', responseCode: 450 })
    })
    const { error } = await (await notify(post({ id: 'sportlov', send: true }))).json()
    expect(error).toContain('3 fick mejlet nu. 5 är kvar.')
  })

  it('is asked for again when our calendar call fails', async () => {
    calendar.works = false
    expect((await calendarChanged()).status).toBe(503)
    calendar.works = true
    expect((await calendarChanged()).status).toBe(200)
    expect((await getPendingEventIds()).has('sportlov')).toBe(true)
  })

  it('is found when a new watch begins, if the last one was down when it was made', async () => {
    const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()
    calendar.events = [{ ...event, created: daysAgo(6) }, { ...event, id: 'old', created: daysAgo(30) }]
    await calendarChanged('sync')
    await calendarChanged('sync')
    expect([...(await getPendingEventIds())]).toEqual(['sportlov'])
    expect(mocks.sendMail).toHaveBeenCalledOnce()
  })

  it('is one question for a whole weekly series, also to Redis', async () => {
    calendar.events = ['20990301', '20990308'].map(day => ({ ...event, id: `serie_${day}` }))
    const asked = vi.spyOn(redis, 'hExists')
    await calendarChanged()
    expect(asked).toHaveBeenCalledOnce()
    asked.mockRestore()
    expect([...(await getPendingEventIds())]).toEqual(['serie'])
    expect((await notify(post({ id: 'serie_20990301', send: false }))).status).toBe(200)
    expect(await getPendingEventIds()).toEqual(new Set())
  })
})

describe('a sign-up', () => {
  const send = async (email: string) => {
    const response = await signUp(post({ email }))
    const answer = [response.status, (await response.json()).message]
    await Promise.all(mocks.after.splice(0))
    return answer
  }

  it('welcomes a new address once, with a way out for someone who never asked', async () => {
    const first = await send('New@example.com')
    expect(await send('new@example.com')).toEqual(first)
    expect(mocks.sendMail).toHaveBeenCalledOnce()
    const mail = mocks.sendMail.mock.calls[0][0]
    const { token } = (await getSubscribers()).find(({ email }) => email === 'new@example.com')!
    expect(mail.to.address).toBe('new@example.com')
    expect(mail.text).toContain('Du får mejlet för att din e-post skrevs på vår webbplats.')
    expect(mail.text).toContain(`Var det inte du? Avsluta här: https://www.klivif.se/avsluta?token=${token}`)
    expect(mail.html).toContain(`/avsluta?token=${token}`)
    expect(mail.headers['List-Unsubscribe']).toContain(token)
    expect((await unsubscribe(post({ token }))).status).toBe(200)
    expect(await countSubscribers()).toBe(2)
  })

  it('counts at once, also when the mail server is slow or down', async () => {
    mocks.sendMail.mockImplementation(() => new Promise(() => {}))
    expect((await signUp(post({ email: 'slow@example.com' }))).status).toBe(200)
    mocks.after.length = 0
    mocks.sendMail.mockRejectedValue(new Error('no server'))
    expect((await send('down@example.com'))[0]).toBe(200)
    expect(await countSubscribers()).toBe(4)
  })
})

describe('a robot that signs up many strangers', () => {
  it('soon gets no more mails out, but everyone is on the list and can leave with the next mail', async () => {
    for (let n = 0; n < 40; n++) await signUp(post({ email: `victim+${n}@example.com` }))
    await Promise.all(mocks.after.splice(0))
    expect(mocks.sendMail).toHaveBeenCalledTimes(30)
    expect(await countSubscribers()).toBe(42)
  })

  it('leaves most of the day\'s mails for the trial form, also when it goes on all day', async () => {
    vi.useFakeTimers({ now: Date.now(), toFake: ['Date'] })
    for (let hour = 0; hour < 24; hour++) {
      for (let n = 0; n < 35; n++) await signUp(post({ email: `victim+${hour}.${n}@example.com` }))
      await Promise.all(mocks.after.splice(0))
      vi.advanceTimersByTime(3_600_000)
    }
    expect(mocks.sendMail).toHaveBeenCalledTimes(100)
    await signUp(post({ email: 'next.day@example.com' }))
    await Promise.all(mocks.after.splice(0))
    expect(mocks.sendMail).toHaveBeenCalledTimes(101)
    vi.useRealTimers()
  })
})

describe('one network that sends many forms', () => {
  const message = { name: 'A', email: 'a@example.com', subject: 'membership', message: 'Hej!' }
  const from = (address: string) => ({ 'x-forwarded-for': address })
  const statuses = async (count: number, send: (n: number) => Promise<Response>) => {
    const all = []
    for (let n = 0; n < count; n++) all.push((await send(n)).status)
    await Promise.all(mocks.after.splice(0))
    return all.map(status => (status === 200 ? '+' : status === 429 ? '-' : '?')).join('')
  }

  it('is stopped for an hour, while everyone else gets through', async () => {
    vi.useFakeTimers({ now: Date.now(), toFake: ['Date'] })
    const send = (address: string, n = 0) => contact(post({ ...message, message: `Fråga ${n}` }, from(address)))
    expect(await statuses(12, n => send('203.0.113.7', n))).toBe('++++++++++--')
    expect(mocks.sendMail).toHaveBeenCalledTimes(10)
    expect((await send('203.0.113.8')).status).toBe(200)
    // What a stranger puts in the header stands before what the server adds.
    expect((await send('198.51.100.1, 203.0.113.7')).status).toBe(429)
    expect(await (await send('203.0.113.7')).json()).toEqual({ message: formTexts.tooMany })
    vi.advanceTimersByTime(3_600_000)
    expect((await send('203.0.113.7')).status).toBe(200)
    vi.useRealTimers()
  })

  it('counts a whole IPv6 network as one, and the two forms separately', async () => {
    expect(await statuses(22, n => signUp(post({ email: `n${n}@example.com` }, from(`2001:db8:1:2::${n}`))))).toBe('+'.repeat(20) + '--')
    expect(await countSubscribers()).toBe(22)
    expect((await contact(post(message, from('2001:db8:1:2::1')))).status).toBe(200)
  })

  it('gets an answer without JavaScript, and may correct its mistakes as often as it needs', async () => {
    const plain = (fields: object) => contact(new Request('https://example.com/api/contact', { method: 'POST', body: new URLSearchParams({ ...message, ...fields }), headers: from('203.0.113.7') }))
    for (let n = 0; n < 15; n++) expect((await plain({ email: 'wrong' })).headers.get('location')).toContain('svar=400')
    for (let n = 0; n < 10; n++) expect((await plain({})).headers.get('location')).toContain('/tack')
    expect((await plain({})).headers.get('location')).toBe('/skickades-inte?svar=429&amne=membership')
  })

  it('leaves no address in Redis', async () => {
    const set = vi.spyOn(Map.prototype, 'set')
    await contact(post(message, from('203.0.113.7')))
    const saved = set.mock.calls.flat().filter(value => typeof value === 'string')
    set.mockRestore()
    expect(saved.filter(value => value.startsWith('form:contact:'))).not.toEqual([])
    expect(saved.join()).not.toContain('203.0.113')
  })

  it('still reaches the club when Redis is down', async () => {
    const multi = vi.spyOn(redis, 'multi').mockImplementation(() => { throw new Error('down') })
    expect((await contact(post(message, from('203.0.113.7')))).status).toBe(200)
    expect(mocks.sendMail).toHaveBeenCalledOnce()
    multi.mockRestore()
  })
})

describe('every mail to a subscriber', () => {
  it('escapes calendar text, shows the last day and carries a personal way out', async () => {
    await calendarChanged()
    mocks.sendMail.mockClear()
    await notify(post({ id: 'sportlov', send: true }))
    const mail = mocks.sendMail.mock.calls[0][0]
    const { token } = (await getSubscribers()).find(({ email }) => email === mail.to.address)!
    expect(mail.html).not.toContain('<b>judo</b>')
    expect(mail.text).toContain('Dag: 1–5 mars')
    expect(mail.text).toContain(`/avsluta?token=${token}`)
    expect(mail.headers['List-Unsubscribe']).toContain(token)
  })

  it('can be ended with its own token and no other', async () => {
    const [{ token, email }] = await getSubscribers()
    expect((await unsubscribe(post({ token: 'guess' }))).status).toBe(404)
    expect(await countSubscribers()).toBe(2)
    expect((await unsubscribe(post({ token }))).status).toBe(200)
    expect((await getSubscribers()).map(subscriber => subscriber.email)).not.toContain(email)
  })

  it('has a link that works, also when two mails are made at once', async () => {
    const [first, second] = await Promise.all([getSubscribers(), getSubscribers()])
    expect(first).toEqual(second)
  })

  it('has a link that works for people from before, and leaves nothing of them behind', async () => {
    redis.reset()
    // The first version of the site saved only the addresses. A later one saved a token for each, but not whose it was.
    await redis.sAdd('email_subscribers', ['first@example.com', 'later@example.com', 'last@example.com'])
    await redis.hSet('subscriber_tokens', { 'later@example.com': 'old-token', 'last@example.com': 'other-token' })
    expect(await unsubscribeToken('wrong')).toBe(false)
    expect(await Promise.all([unsubscribeToken('old-token'), unsubscribeToken('other-token')])).toEqual([true, true])
    const [{ email, token }, ...others] = await getSubscribers()
    expect([email, others]).toEqual(['first@example.com', []])
    expect(await unsubscribeToken(token)).toBe(true)
    expect([await redis.sCard('email_subscribers'), await redis.hLen('subscriber_tokens'), await redis.hLen('token_owners')]).toEqual([0, 0, 0])
  })

  it('never reads the whole list for a made-up token', async () => {
    const readAll = vi.spyOn(redis, 'hGetAll')
    for (let n = 0; n < 5; n++) expect(await unsubscribeToken(`wrong${n}`)).toBe(false)
    expect(readAll).not.toHaveBeenCalled()
    readAll.mockRestore()
  })

  it('shows the form, and ends nothing, when the address is only opened', async () => {
    const [{ token }] = await getSubscribers()
    const response = openLink(new Request(`https://example.com/api/subscribers/unsubscribe?token=${token}`))
    expect([response.status, response.headers.get('location')]).toEqual([303, `/avsluta?token=${token}`])
    expect(await countSubscribers()).toBe(2)
  })

  it('answers on its own page when the form is sent without JavaScript', async () => {
    const [{ token }] = await getSubscribers()
    const send = (value: string) =>
      unsubscribe(new Request('https://example.com/api/subscribers/unsubscribe', { method: 'POST', body: new URLSearchParams({ token: value }) }))
    const pages = [await send(token), await send(token), await send('')].map(({ headers }) => headers.get('location'))
    expect(pages).toEqual(['/avsluta?svar=200', '/avsluta?svar=404', '/avsluta?svar=400'])
  })

  it('can be ended by the button of a mail program, which gets a plain answer', async () => {
    const [{ token }] = await getSubscribers()
    const oneClick = await unsubscribe(new Request(`https://example.com/api/subscribers/unsubscribe?token=${token}`, {
      method: 'POST', body: new URLSearchParams({ 'List-Unsubscribe': 'One-Click' }),
    }))
    expect(oneClick.status).toBe(200)
    expect(await countSubscribers()).toBe(1)
  })
})
