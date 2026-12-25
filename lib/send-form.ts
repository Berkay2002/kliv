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

/** Sends values to one of our API routes. Never throws, and gives up after ten seconds unless told otherwise. */
export async function sendForm(url: string, values?: object, method = 'POST', timeout = 10_000): Promise<Answer> {
  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: values && JSON.stringify(values),
      signal: AbortSignal.timeout(timeout),
    })
    // The admin routes call the message `error`.
    const data = await response.json()
    const { message, error, errors } = data
    return { ok: response.ok, status: response.status, message: message ?? error ?? (response.ok ? '' : formTexts.noAnswer), errors: errors ?? {}, data }
  } catch (error) {
    // The server may have done its work although nobody heard the answer.
    const message = (error as Error).name === 'TimeoutError' ? formTexts.unknown : formTexts.noAnswer
    return { ok: false, status: 0, message, errors: {}, data: {} }
  }
}
