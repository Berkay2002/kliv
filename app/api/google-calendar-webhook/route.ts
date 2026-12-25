import { after, NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { organizationInfo } from '@/config/content'
import { secretsMatch } from '@/lib/admin-auth'
import { sendEmail } from '@/lib/email'
import { calendarWebhookToken, listEvents } from '@/lib/google'
import { siteUrl } from '@/lib/site'
import { addPendingEvents } from '@/lib/subscribers'

const HOUR = 60 * 60 * 1000

/** New events wait for the administrator, who decides on /admin if subscribers get a mail. */
async function queueNewEvents() {
  const since = new Date(Date.now() - HOUR)
  const created = (await listEvents({ updatedMin: since })).filter(
    ({ created, status }) => status !== 'cancelled' && created && new Date(created) > since,
  )
  const added = await addPendingEvents(created.map(({ id }) => id))
  if (added.length === 0) return

  const titles = created.filter(({ id }) => added.includes(id)).map(({ summary }) => `– ${summary ?? 'Aktivitet'}`)
  await sendEmail({
    to: organizationInfo.contact.email,
    subject: added.length === 1 ? 'En ny aktivitet väntar på dig' : `${added.length} nya aktiviteter väntar på dig`,
    text: `${titles.join('\n')}\n\nVälj om prenumeranterna ska få ett mejl:\n${siteUrl}/admin`,
  })
}

/** Google calls this when the calendar changes. */
export async function POST(request: Request) {
  // Only Google knows the token of the watch we registered (lib/google.ts).
  if (!secretsMatch(request.headers.get('X-Goog-Channel-Token'), calendarWebhookToken())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (request.headers.get('X-Goog-Resource-State') === 'exists') {
    revalidateTag('activities', { expire: 0 })
    // Google wants a quick answer.
    after(() => queueNewEvents().catch(error => console.error('Webhook:', error instanceof Error ? error.message : 'unknown error')))
  }
  return NextResponse.json({ ok: true })
}
