import { readForm } from '@/lib/forms'
import { unsubscribe } from '@/lib/subscribers'

/**
 * Ends one subscription. The random token from the mail is the right to do so. Called by the button on
 * /avsluta, and directly by mail programs (RFC 8058), which send the token in the address.
 */
export async function POST(request: Request) {
  const { field, reply } = await readForm(request)
  const token = new URL(request.url).searchParams.get('token') || field('token')
  if (!token) return reply(400, 'Länken är inte hel. Öppna den från mejlet igen.')

  try {
    await unsubscribe(token)
    // The same answer when the person has already left.
    return reply(200, 'Klart. Du får inga fler mejl från oss.')
  } catch {
    return reply(503, 'Det gick inte just nu. Försök igen senare.')
  }
}
