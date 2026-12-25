import { contactForm, organizationInfo } from '@/config/content'
import { isEmailAddress, sendEmail } from '@/lib/email'
import { HONEYPOT, readForm } from '@/lib/forms'

const LIMITS = { name: 100, email: 254, phone: 40, message: 5000 }

export async function POST(request: Request) {
  const { field, reply } = await readForm(request)
  const { fields, messages } = contactForm
  if (field(HONEYPOT)) return reply(200, messages.success)

  const input = { name: field('name'), email: field('email'), phone: field('phone'), message: field('message') }
  const subject = fields.subject.options.find(option => option.value === field('subject'))

  const errors: Record<string, string> = {}
  if (!input.name) errors.name = fields.name.required
  if (!input.email) errors.email = fields.email.required
  else if (!isEmailAddress(input.email)) errors.email = fields.email.invalid
  if (!subject) errors.subject = fields.subject.required
  if (!input.message) errors.message = fields.message.required
  for (const [name, limit] of Object.entries(LIMITS) as [keyof typeof LIMITS, number][]) {
    if (input[name].length > limit) errors[name] = `Skriv högst ${limit} tecken.`
  }
  if (!subject || Object.keys(errors).length > 0) return reply(400, messages.invalid, errors)

  const sent = await sendEmail({
    to: organizationInfo.contact.email,
    replyTo: input.email,
    // A line break in a subject could add headers to the mail.
    subject: `${subject.label}: ${input.name}`.replace(/\s+/g, ' '),
    text: [
      `Ämne: ${subject.label}`,
      `Namn: ${input.name}`,
      `E-post: ${input.email}`,
      input.phone && `Telefon: ${input.phone}`,
      `\n${input.message}\n`,
      'Skickat från formuläret på webbplatsen. Svara på mejlet för att svara personen.',
    ].filter(Boolean).join('\n'),
  })
  return sent ? reply(200, messages.success) : reply(503, messages.error)
}
