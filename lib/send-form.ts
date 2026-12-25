import { formTexts } from '@/config/content'

export interface Answer {
  ok: boolean
  /** The HTTP status, or 0 when no answer came. */
  status: number
  message: string
  /** Message per field name. */
  errors: Record<string, string>
  /** Everything the server sent, for the admin page. */
  data: Record<string, unknown>
}

/** What our API routes send. The admin routes add their own fields, and call the message `error`. */
interface ServerAnswer extends Record<string, unknown> {
  message?: string
  error?: string
  errors?: Record<string, string>
}

/** Sends values to one of our API routes. Never throws, and gives up after ten seconds unless told otherwise. */
export async function sendForm(url: string, values?: object, method = 'POST', timeout = 10_000): Promise<Answer> {
  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: values && JSON.stringify(values),
      signal: AbortSignal.timeout(timeout),
    })
    const data: ServerAnswer = await response.json()
    const { message, error, errors } = data
    return { ok: response.ok, status: response.status, message: message ?? error ?? (response.ok ? '' : formTexts.noAnswer), errors: errors ?? {}, data }
  } catch {
    return { ok: false, status: 0, message: formTexts.noAnswer, errors: {}, data: {} }
  }
}
