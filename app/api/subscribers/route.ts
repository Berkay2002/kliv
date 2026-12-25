import { after } from 'next/server'
import { emailFaults, formTexts } from '@/config/content'
import { emailFault } from '@/lib/email'
import { readForm } from '@/lib/forms'
import { HONEYPOT } from '@/lib/honeypot'
import { sendWelcome } from '@/lib/newsletter'
import { addSubscriber, maySend } from '@/lib/subscribers'

/** The mail goes out after the answer, and the mail server may be slow. */
export const maxDuration = 60

const THANKS = 'Tack! Vi mejlar dig när det finns en ny aktivitet.'

export async function POST(request: Request) {
  const { field, reply } = await readForm(request)
  if (field(HONEYPOT)) return reply(200, THANKS)

  const email = field('email').toLowerCase()
  const fault = email ? emailFault(email) : emailFaults.other
  if (fault) return reply(400, fault, { email: fault })

  try {
    if (!(await maySend('signup', request))) return reply(429, formTexts.tooMany)
    const token = await addSubscriber(email)
    // Anyone can write anyone's address here, so a new one is told and can leave at once.
    if (token) after(() => sendWelcome(email, token))
    // The same answer for a new and a known address, so nobody can test who subscribes.
    return reply(200, THANKS)
  } catch {
    return reply(503, 'Det gick inte att spara din adress just nu. Försök igen senare.')
  }
}
