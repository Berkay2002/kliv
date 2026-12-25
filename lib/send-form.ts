import { formTexts } from '@/config/content'

export interface Answer {
  ok: boolean
  /** The HTTP status, or 0 when no answer from the server itself came. */
  status: number
  message: string
  /** Nobody knows if the server did its work. Sending again could do it twice. */
  unsure?: boolean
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

export const noAnswer: Answer = { ok: false, status: 0, message: formTexts.noAnswer, errors: {}, data: {} }

/** Sends values to one of our API routes. Never throws, and gives up after ten seconds unless told otherwise. */
export async function sendForm(url: string, values?: object, method = 'POST', timeout = 10_000): Promise<Answer> {
  let errorStatus = 0
  // Without a network nothing leaves the browser. A connection that breaks later can have carried it all the way.
  const isOffline = navigator.onLine === false
  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: values && JSON.stringify(values),
      signal: AbortSignal.timeout(timeout),
    })
    if (!response.ok) errorStatus = response.status
    const data: ServerAnswer = await response.json()
    const { message, error, errors } = data
    return { ok: response.ok, status: response.status, message: message ?? error ?? (response.ok ? '' : formTexts.failed), unsure: response.status === 504, errors: errors ?? {}, data }
  } catch (error) {
    // The server may have done its work although nobody heard the answer. 504 comes from the host when the route is too slow.
    const isLate = errorStatus === 504 || (error as Error).name === 'TimeoutError'
    const isBroken = (error as Error).name === 'TypeError' && !isOffline
    // An error page instead of an answer: the server is broken, not the visitor's internet.
    const message = isLate ? formTexts.unknown : errorStatus ? formTexts.failed : formTexts.noAnswer
    return { ok: false, status: 0, message, unsure: isLate || isBroken, errors: {}, data: {} }
  }
}
