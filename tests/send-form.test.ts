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

  it('always has something to say when the server is gone or answers nonsense', async () => {
    for (const answer of [() => { throw new TypeError('offline') }, () => new Response('<html>', { status: 504 }), () => Response.json({}, { status: 500 })]) {
      answerWith(answer)
      const result = await sendForm('/api/contact', {})
      expect(result.ok).toBe(false)
      expect(result.message).not.toBe('')
    }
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
