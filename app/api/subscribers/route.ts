import { isEmailAddress } from '@/lib/email'
import { readForm } from '@/lib/forms'
import { HONEYPOT } from '@/lib/honeypot'
import { addSubscriber } from '@/lib/subscribers'

const THANKS = 'Tack! Vi mejlar dig när det finns en ny aktivitet.'

export async function POST(request: Request) {
  const { field, reply } = await readForm(request, undefined, '/tack/lovaktiviteter')
  if (field(HONEYPOT)) return reply(200, THANKS)

  const email = field('email').toLowerCase()
  if (!isEmailAddress(email)) {
    const message = 'Skriv en e-postadress, till exempel namn@exempel.se.'
    return reply(400, message, { email: message })
  }

  try {
    await addSubscriber(email)
    // The same answer for a new and a known address, so nobody can test who subscribes.
    return reply(200, THANKS)
  } catch {
    return reply(503, 'Det gick inte att spara din adress just nu. Försök igen senare.')
  }
}
