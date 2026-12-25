import { afterEach, describe, expect, it, vi } from 'vitest'
import { formTexts } from '@/config/content'
import { sendForm } from '@/lib/send-form'

afterEach(() => vi.unstubAllGlobals())
const answerWith = (answer: () => unknown) => vi.stubGlobal('fetch', vi.fn(async () => answer()))

describe('sendForm', () => {
  it('passes on the message and the errors per field', async () => {
    answerWith(() => Response.json({ message: 'Fel', errors: { email: 'Skriv din e-post.' } }, { status: 400 }))
    expect(await sendForm('/api/contact', {})).toMatchObject({ ok: false, message: 'Fel', errors: { email: 'Skriv din e-post.' } })
    answerWith(() => Response.json({ error: 'Nej' }, { status: 502 }))
    expect(await sendForm('/api/admin/events', {}, 'PUT')).toMatchObject({ ok: false, message: 'Nej', errors: {} })
  })

  it.each([
    ['no network', () => { throw new TypeError('offline') }, 0, formTexts.noAnswer],
    ['the sign-in page of a public network', () => new Response('<html>'), 0, formTexts.noAnswer],
    ['an error page', () => new Response('<html>', { status: 500 }), 0, formTexts.failed],
    ['an answer without a message', () => Response.json({}, { status: 500 }), 500, formTexts.failed],
    ['the host giving up on a slow route', () => new Response('<html>', { status: 504 }), 0, formTexts.unknown],
  ])('blames the right part: %s', async (_, answer, status, message) => {
    answerWith(answer)
    expect(await sendForm('/api/contact', {})).toMatchObject({ ok: false, status, message })
  })

  it('gives up after ten seconds', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    answerWith(() => Response.json({ message: 'Tack' }))
    expect((await sendForm('/api/contact', {})).ok).toBe(true)
    expect(timeout).toHaveBeenCalledWith(10_000)
  })

  it('says that nobody knows if it arrived when the answer takes too long', async () => {
    answerWith(() => { throw new DOMException('too slow', 'TimeoutError') })
    expect(await sendForm('/api/contact', {})).toMatchObject({ ok: false, status: 0, message: formTexts.unknown })
    answerWith(() => { throw new TypeError('offline') })
    expect((await sendForm('/api/contact', {})).message).toBe(formTexts.noAnswer)
  })
})
