import { contactForm, formTexts, organizationInfo } from '@/config/content'
import { emailFault, sendEmail } from '@/lib/email'
import { readForm } from '@/lib/forms'
import { HONEYPOT } from '@/lib/honeypot'
import { endForm, maySend, startForm } from '@/lib/subscribers'

/** Longer than MAIL_DEADLINE_MS. */
export const maxDuration = 30
/** Some mail servers take the mail and confirm it many seconds later. The form in the browser waits 25 seconds. */
const MAIL_DEADLINE_MS = 20_000

const LIMITS = { name: 100, email: 254, phone: 40, message: 5000 }

export async function POST(request: Request) {
  const { field, reply } = await readForm(request)
  const { fields, messages } = contactForm
  if (field(HONEYPOT)) return reply(200, messages.success)

  // One line each, so that nobody can make up more lines in the mail to the club.
  const line = (name: string) => field(name).replace(/\s+/g, ' ')
  const input = { name: line('name'), email: field('email'), phone: line('phone'), message: field('message') }
  // From the page of an activity. Anyone can send another text, so it is only told, like the message.
  const activity = line('activity').slice(0, 200)
  const subject = fields.subject.options.find(option => option.value === field('subject'))

  const errors: Record<string, string> = {}
  if (!input.name) errors.name = fields.name.required
  const fault = input.email ? emailFault(input.email) : fields.email.required
  if (fault) errors.email = fault
  if (!subject) errors.subject = fields.subject.required
  // The trial has its own short form: the child's age instead of a message.
  const isTrial = subject?.value === 'prova-judo'
  const age = field('age')
  if (isTrial && !/^[1-9]\d?$/.test(age)) errors.age = fields.age.required
  if (!isTrial && !input.message) errors.message = fields.message.required
  for (const [name, limit] of Object.entries(LIMITS) as [keyof typeof LIMITS, number][]) {
    const over = input[name].length - limit
    if (over > 0) errors[name] = `Skriv högst ${limit} tecken. Ta bort ${over}.`
  }
  if (!subject || Object.keys(errors).length > 0) return reply(400, messages.invalid, errors)

  const mail = {
    to: organizationInfo.contact.email,
    replyTo: input.email,
    subject: `${subject.label}${isTrial ? `, ${age} år` : activity && `, ${activity}`}: ${input.name}`,
    text: [
      [
        `Ämne: ${subject.label}`,
        activity && `Aktivitet: ${activity}`,
        `Namn: ${input.name}`,
        `E-post: ${input.email}`,
        input.phone && `Telefon: ${input.phone}`,
        isTrial && `Barnets ålder: ${age} år`,
      ].filter(Boolean).join('\n'),
      input.message,
      'Skickat från formuläret på webbplatsen. Svara på mejlet för att svara personen.',
    ].filter(Boolean).join('\n\n'),
  }
  const form = JSON.stringify(mail)

  const latest = Date.now() + MAIL_DEADLINE_MS
  const deadline = new Promise<'unknown'>(resolve => setTimeout(resolve, MAIL_DEADLINE_MS, 'unknown'))
  let state = 'mine'
  try {
    if (!(await maySend('contact', request))) return reply(429, formTexts.tooMany)
    // The same form is already on its way: wait for how that goes, and send this one only if the first one failed.
    while ((state = await startForm(form)) === 'sending') {
      if (Date.now() > latest - 1000) return reply(504, formTexts.unknown)
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
  } catch {
    // Without the database nobody can be counted or recognised, but a parent must still reach the club.
    state = 'mine'
  }
  if (state === 'sent') return reply(200, messages.success)
  if (state === 'unknown') return reply(504, formTexts.unknown)

  const mailed = sendEmail(mail).then(async result => {
    await endForm(form, result).catch(() => {}) // The mark also ends by itself.
    return result
  })
  const sent = await Promise.race([mailed, deadline])
  if (sent === 'unknown') return reply(504, formTexts.unknown)
  return sent === 'sent' ? reply(200, messages.success) : reply(503, formTexts.failed)
}
