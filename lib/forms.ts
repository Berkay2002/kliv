import { NextResponse } from 'next/server'

/**
 * The public forms are sent with fetch, and as ordinary form posts when JavaScript is missing.
 * The first gets JSON back, the second a page: `thanksPage` or /skickades-inte, or `ownPage` with the status as ?svar=.
 */
export async function readForm(request: Request, ownPage?: string, thanksPage = '/tack') {
  const isPlainForm = !request.headers.get('content-type')?.includes('application/json')
  const body: unknown = await (isPlainForm ? request.formData().then(Object.fromEntries) : request.json()).catch(() => null)
  const values = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}

  return {
    /** Trimmed text of a field, or an empty text. */
    field: (name: string) => (typeof values[name] === 'string' ? values[name].trim() : ''),
    reply(status: number, message: string, errors?: Record<string, string>) {
      if (!isPlainForm) return NextResponse.json({ message, errors }, { status })
      // A relative address: behind a proxy the server doesn't always know its own name.
      const page = ownPage ? `${ownPage}?svar=${status}` : status < 400 ? thanksPage : '/skickades-inte'
      return new NextResponse(null, { status: 303, headers: { Location: page } })
    },
  }
}
