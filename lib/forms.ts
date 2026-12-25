import { NextResponse } from 'next/server'

/**
 * The public forms are sent with fetch, and as ordinary form posts when JavaScript is missing.
 * The first gets JSON back, the second a page: /tack or /skickades-inte, or `ownPage` with the status as ?svar=.
 * /skickades-inte also gets the names of the wrong fields, never what was written in them.
 */
export async function readForm(request: Request, ownPage?: string) {
  const isPlainForm = !request.headers.get('content-type')?.includes('application/json')
  const body: unknown = await (isPlainForm ? request.formData().then(Object.fromEntries) : request.json()).catch(() => null)
  const values = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}

  return {
    /** Trimmed text of a field, or an empty text. */
    field: (name: string) => (typeof values[name] === 'string' ? values[name].trim() : ''),
    reply(status: number, message: string, errors?: Record<string, string>) {
      if (!isPlainForm) return NextResponse.json({ message, errors }, { status })
      // A relative address: behind a proxy the server doesn't always know its own name.
      const query = new URLSearchParams({ svar: String(status) })
      if (!ownPage && errors) query.set('fel', Object.keys(errors).join(' '))
      // Only the contact forms have a subject. It says which of the forms to link back to.
      if (!ownPage && typeof values.subject === 'string') query.set('amne', values.subject)
      const page = !ownPage && status < 400 ? '/tack' : `${ownPage ?? '/skickades-inte'}?${query}`
      return new NextResponse(null, { status: 303, headers: { Location: page } })
    },
  }
}
