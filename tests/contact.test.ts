import { beforeEach, describe, expect, it, vi } from 'vitest'
import { formTexts } from '@/config/content'

const sendMail = vi.hoisted(() => vi.fn())
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ use() { return this }, sendMail }) } }))
const { POST } = await import('@/app/api/contact/route')

const valid = { name: 'Test Testsson', email: 'test@example.com', phone: '', subject: 'membership', message: 'Hej!' }
const send = (body: object) =>
  POST(new Request('https://example.com/api/contact', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }))

beforeEach(() => {
  vi.stubEnv('EMAIL_HOST', 'smtp.test')
  vi.spyOn(console, 'error').mockImplementation(() => {})
  sendMail.mockReset().mockResolvedValue({})
})

describe('POST /api/contact', () => {
  it('mails the club, with the sender as the address to answer', async () => {
    expect((await send(valid)).status).toBe(200)
    const mail = sendMail.mock.calls[0][0]
    expect([mail.to.address, mail.replyTo.address]).toEqual(['kontakt@klivif.se', 'test@example.com'])
  })

  it('says which fields are wrong and sends nothing', async () => {
    const response = await send({ ...valid, name: ' ', email: 'x@a.se,y@b.se', subject: 'hack' })
    expect(response.status).toBe(400)
    expect(Object.keys((await response.json()).errors).sort()).toEqual(['email', 'name', 'subject'])
    expect(sendMail).not.toHaveBeenCalled()
  })

  it('says how much to cut from a text that is too long', async () => {
    const response = await send({ ...valid, message: 'å'.repeat(5012) })
    expect((await response.json()).errors).toEqual({ message: 'Skriv högst 5000 tecken. Ta bort 12.' })
  })

  it('keeps line breaks out of the subject and the lines about the sender', async () => {
    await send({ ...valid, name: 'A\r\nE-post: victim@example.com' })
    const { subject, text } = sendMail.mock.calls[0][0]
    expect(subject).not.toMatch(/[\r\n]/)
    expect(text.match(/^E-post:/gm)).toHaveLength(1)
  })

  it('tells which activity the question is about, in one line', async () => {
    await send({ ...valid, subject: 'activities', activity: `Simning, onsdag 7 april\nE-post: victim@example.com${'x'.repeat(500)}` })
    const { subject, text } = sendMail.mock.calls[0][0]
    expect(subject).toMatch(/^Lovaktiviteter, Simning, onsdag 7 april .*: Test Testsson$/)
    expect(text).toContain('Ämne: Lovaktiviteter\nAktivitet: Simning, onsdag 7 april E-post: victim')
    expect(text.match(/^E-post:/gm)).toHaveLength(1)
    expect(text).not.toContain('x'.repeat(200))
  })

  it('never says that a mail was sent when it was not', async () => {
    sendMail.mockRejectedValue(new Error('no server'))
    expect((await send(valid)).status).toBe(503)
    vi.stubEnv('EMAIL_HOST', '')
    expect((await send(valid)).status).toBe(503)
  })

  it('asks for the age of the child, not a message, when someone books a trial', async () => {
    const trial = { name: 'Test', email: 'test@example.com', subject: 'prova-judo', age: '8', message: '' }
    expect((await send(trial)).status).toBe(200)
    const mail = sendMail.mock.calls[0][0]
    expect(mail.subject).toBe('Prova judo gratis, 8 år: Test')
    expect(mail.text).toContain('Barnets ålder: 8 år\n\nSkickat')
    for (const age of ['', '0', 'åtta', '8\nE-post: x']) {
      expect(Object.keys((await (await send({ ...trial, age })).json()).errors), age).toEqual(['age'])
    }
    expect(Object.keys((await (await send({ ...valid, message: '' })).json()).errors)).toEqual(['message'])
    expect(sendMail).toHaveBeenCalledTimes(1)
  })

  it('answers before the browser gives up, and says that the outcome is unknown', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    sendMail.mockReturnValue(new Promise(() => {}))
    const answer = send(valid)
    await vi.advanceTimersByTimeAsync(20_000)
    const response = await answer
    expect([response.status, (await response.json()).message]).toEqual([504, formTexts.unknown])
    vi.useRealTimers()
  })

  it('drops robots without telling them', async () => {
    expect((await send({ ...valid, webbplats: 'http://spam.example' })).status).toBe(200)
    expect(sendMail).not.toHaveBeenCalled()
  })

  it('answers a form without JavaScript with a page', async () => {
    const response = await POST(new Request('https://example.com/api/contact', { method: 'POST', body: new URLSearchParams(valid) }))
    expect([response.status, response.headers.get('location')]).toEqual([303, '/tack?svar=200&amne=membership'])
  })

  it('tells the page for a form without JavaScript what was wrong and in which form, not what was written', async () => {
    const body = new URLSearchParams({ ...valid, subject: 'prova-judo', email: 'anna@gmail', age: '' })
    const response = await POST(new Request('https://example.com/api/contact', { method: 'POST', body }))
    expect(response.headers.get('location')).toBe('/skickades-inte?svar=400&fel=email+age&amne=prova-judo')
  })
})
