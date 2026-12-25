import { formTexts } from '@/config/content'

export interface Answer {
  ok: boolean
  message: string
  /** Message per field name. */
  errors: Record<string, string>
}

/** Sends values to one of our API routes. Never throws, and gives up after ten seconds. */
export async function sendForm(url: string, values: object, method = 'POST'): Promise<Answer> {
  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
      signal: AbortSignal.timeout(10_000),
    })
    // The admin routes call the message `error`.
    const { message, error, errors } = await response.json()
    return { ok: response.ok, message: message ?? error ?? (response.ok ? '' : formTexts.noAnswer), errors: errors ?? {} }
  } catch {
    return { ok: false, message: formTexts.noAnswer, errors: {} }
  }
}
