import nodemailer, { type Transporter } from 'nodemailer'
import { emailFaults } from '@/config/content'

const port = Number(process.env.EMAIL_PORT || 587)

const settings = {
  host: process.env.EMAIL_HOST,
  port,
  secure: port === 465,
  auth: process.env.EMAIL_USER ? { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS } : undefined,
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  // Some servers take the mail and confirm it many seconds later. Giving up early would send it twice.
  socketTimeout: 20_000,
}

/** A new connection for each mail. One that is kept can die while the server sleeps, and the next visitor then waits 20 seconds. */
const single = nodemailer.createTransport(settings)

/** Keeps its connections, for many mails in a row. Close it afterwards. */
export const openPool = () => nodemailer.createTransport({ ...settings, pool: true })

/**
 * One plain address and nothing else. Commas, semicolons, quotes and brackets are refused because a
 * mail library can read them as a list of several recipients. Å, ä and ö work after the @ (the library translates them),
 * but many mail servers refuse them before it.
 */
export function isEmailAddress(text: string): boolean {
  return text.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[a-z0-9åäöéü-]+\.)+[a-z0-9-]{2,}$/i.test(text)
}

/** What is wrong with an address, in words that help to correct it. Undefined when nothing is. */
export function emailFault(text: string): string | undefined {
  if (isEmailAddress(text)) return
  if (text.length > 254) return emailFaults.other // Before the patterns below, which are slow on very long texts.
  if (/\s/.test(text)) return emailFaults.space
  if (!text.includes('@')) return emailFaults.noAt
  if (/[.,;]$/.test(text)) return emailFaults.end
  if (/[^\x00-\x7f].*@/.test(text)) return emailFaults.letters
  if (/@.*,/.test(text)) return emailFaults.comma
  if (/@[^.]*$/.test(text)) return emailFaults.noEnding
  return emailFaults.other
}

/** For text from forms and the calendar that goes into the HTML of a mail. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`)
}

export interface Mail {
  to: string
  subject: string
  text: string
  html?: string
  replyTo?: string
  /** Address that ends the subscription, for the button that mail programs show. */
  unsubscribeUrl?: string
}

/**
 * `sent` when the mail server took the mail, `refused` when it says no to this address, and `failed` when the server
 * itself has trouble. The address is never logged.
 */
export async function sendEmail({ to, subject, text, html, replyTo, unsubscribeUrl }: Mail, sender: Pick<Transporter, 'sendMail'> = single): Promise<'sent' | 'refused' | 'failed'> {
  if (!process.env.EMAIL_HOST) {
    console.error('EMAIL_HOST is not configured')
    return 'failed'
  }
  const address = (value: string) => ({ name: '', address: value }) // an object is never parsed as a list
  try {
    await sender.sendMail({
      from: { name: 'Kliv IF', address: process.env.EMAIL_USER || 'kontakt@klivif.se' },
      to: address(to),
      subject,
      text,
      html,
      replyTo: replyTo && address(replyTo),
      headers: unsubscribeUrl
        ? { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
        : undefined,
    })
    return 'sent'
  } catch (error) {
    const { code, command, responseCode } = error as { code?: string; command?: string; responseCode?: number }
    console.error('A mail could not be sent:', code ?? 'unknown error')
    return command === 'RCPT TO' && responseCode ? 'refused' : 'failed'
  }
}
