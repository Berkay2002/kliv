import { emailFaults } from '@/config/content'
import { emailFault } from '@/lib/email'
import { readForm } from '@/lib/forms'
import { HONEYPOT } from '@/lib/honeypot'
import { addSubscriber } from '@/lib/subscribers'

const THANKS = 'Tack! Vi mejlar dig när det finns en ny aktivitet.'

export async function POST(request: Request) {
  const { field, reply } = await readForm(request)
  if (field(HONEYPOT)) return reply(200, THANKS)

  const email = field('email').toLowerCase()
  const fault = email ? emailFault(email) : emailFaults.other
  if (fault) return reply(400, fault, { email: fault })

  try {
    await addSubscriber(email)
    // The same answer for a new and a known address, so nobody can test who subscribes.
    return reply(200, THANKS)
  } catch {
    return reply(503, 'Det gick inte att spara din adress just nu. Försök igen senare.')
  }
}
