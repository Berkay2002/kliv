import { NextResponse } from 'next/server'

/**
 * Both public forms are sent with fetch, and as ordinary form posts when JavaScript is missing.
 * The first gets JSON back, the second a page.
 */
export async function readForm(request: Request) {
  const isPlainForm = !request.headers.get('content-type')?.includes('application/json')
  const body: unknown = await (isPlainForm ? request.formData().then(Object.fromEntries) : request.json()).catch(() => null)
  const values = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}

  return {
    /** Trimmed text of a field, or an empty text. */
    field: (name: string) => (typeof values[name] === 'string' ? values[name].trim() : ''),
    reply(status: number, message: string, errors?: Record<string, string>) {
      if (!isPlainForm) return NextResponse.json({ message, errors }, { status })
      return NextResponse.redirect(new URL(status < 400 ? '/tack' : '/skickades-inte', request.url), 303)
    },
  }
}

/** A field that people never see. Robots fill it in, and get the same answer as everyone else. */
export const HONEYPOT = 'webbplats'
