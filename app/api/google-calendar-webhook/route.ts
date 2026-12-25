import { after, NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { organizationInfo } from '@/config/content'
import { secretsMatch } from '@/lib/admin-auth'
import { sendEmail } from '@/lib/email'
import { calendarWebhookToken, listEvents } from '@/lib/google'
import { siteUrl } from '@/lib/site'
import { addPendingEvents, tellAboutNew } from '@/lib/subscribers'

/** The mail goes out after the answer, and the mail server may be slow. */
export const maxDuration = 60

/** Looks two weeks back, so that calls we missed are made up for, also when the watch has been down for a while. */
const LOOK_BACK_MS = 14 * 24 * 60 * 60 * 1000

/** New events wait for the administrator, who decides on /admin if subscribers get a mail. */
async function queueNewEvents() {
  const since = new Date(Date.now() - LOOK_BACK_MS)
  await addPendingEvents((await listEvents()).filter(
    ({ created, status }) => status !== 'cancelled' && created && new Date(created) > since,
  ))
}

/** Also those that a mail server in trouble refused last time. */
const tellClub = () => tellAboutNew(async names => 'sent' === await sendEmail({
  to: organizationInfo.contact.email,
  subject: names.length === 1 ? 'En ny aktivitet väntar på dig' : `${names.length} nya aktiviteter väntar på dig`,
  text: `${names.map(name => `– ${name}`).join('\n')}\n\nVälj om prenumeranterna ska få ett mejl:\n${siteUrl}/admin`,
}))

const logError = (error: unknown) => console.error('Webhook:', error instanceof Error ? error.message : 'unknown error')

/** Google calls this when the calendar changes, and when a new watch begins: every third day (vercel.json). */
export async function POST(request: Request) {
  // Only Google knows the token of the watch we registered (lib/google.ts).
  if (!secretsMatch(request.headers.get('X-Goog-Channel-Token'), calendarWebhookToken())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  revalidateTag('activities', 'max')
  try {
    await queueNewEvents()
    // The events are safe in the queue, so Google doesn't have to wait for this.
    after(() => tellClub().catch(logError))
  } catch (error) {
    logError(error)
    return NextResponse.json({ error: 'Try again' }, { status: 503 }) // Google then calls again.
  }
  return NextResponse.json({ ok: true })
}
