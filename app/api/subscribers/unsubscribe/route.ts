import { NextResponse } from 'next/server'
import { unsubscribePage } from '@/config/content'
import { readForm } from '@/lib/forms'
import { unsubscribe } from '@/lib/subscribers'

/** Mail programs without a button of their own open the address in a browser. That only shows the form. */
export function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token') ?? ''
  return new NextResponse(null, { status: 303, headers: { Location: `/avsluta?token=${encodeURIComponent(token)}` } })
}

/**
 * Ends one subscription. The random token from the mail is the right to do so. Mail programs call it directly with
 * the token in the address (RFC 8058) and want a plain answer; the form on /avsluta sends it as a field.
 */
export async function POST(request: Request) {
  const oneClickToken = new URL(request.url).searchParams.get('token')
  if (oneClickToken) {
    const status = await unsubscribe(oneClickToken).then(() => 200, () => 503)
    return new NextResponse(null, { status })
  }

  const { field, reply } = await readForm(request, '/avsluta')
  const { done, noToken, oldLink, error } = unsubscribePage
  const token = field('token')
  if (!token) return reply(400, noToken.text)

  try {
    return await unsubscribe(token) ? reply(200, done.text) : reply(404, `${oldLink.title}. ${oldLink.text}`)
  } catch {
    return reply(503, `${error.title}. ${error.text}`)
  }
}
