import { NextResponse } from 'next/server'
import { toActivity } from '@/lib/activities'
import { requireAdminAuth } from '@/lib/admin-auth'
import { listEvents } from '@/lib/google'
import { mailSubscribers } from '@/lib/newsletter'
import { decideEvent, startSending, stopSending } from '@/lib/subscribers'

export const maxDuration = 60

/** The administrator's decision about a new activity: `{ id, send: true }` mails the subscribers, `send: false` does not. */
export async function POST(request: Request) {
  const denied = await requireAdminAuth()
  if (denied) return denied

  const { id, send } = ((await request.json().catch(() => null)) ?? {}) as { id?: unknown; send?: unknown }
  if (typeof id !== 'string' || !id || typeof send !== 'boolean') {
    return NextResponse.json({ error: 'Något saknas. Ladda om sidan.' }, { status: 400 })
  }

  const done = () => NextResponse.json({ error: 'Det här är redan klart, eller så skickas mejlen just nu.' }, { status: 409 })
  try {
    if (!send) return (await decideEvent(id)) ? NextResponse.json({ sent: 0, total: 0 }) : done()

    const event = (await listEvents()).find(item => item.id === id)
    if (!event) return NextResponse.json({ error: 'Aktiviteten finns inte längre i kalendern.' }, { status: 404 })
    if (!(await startSending(id))) return done()
    try {
      const { sent, unsure, total, left } = await mailSubscribers(toActivity(event))
      const lost = `Mejlservern svarade inte om ${unsure} mejl. Vi skickar dem inte igen, så att ingen får två.`
      if (left > 0) {
        const error = unsure > 0
          ? `${sent} fick mejlet nu. ${lost} ${left} är kvar. Vänta en stund innan du skickar till resten.`
          : sent === 0
          ? 'Inget mejl kunde skickas. Försök igen senare, eller välj att inte skicka fler.'
          : `${sent} fick mejlet nu. ${left} är kvar. Tryck igen för att skicka till resten, eller välj att inte skicka fler.`
        return NextResponse.json({ error, mailed: total - left, total }, { status: 502 })
      }
      await decideEvent(id)
      // 409 is the status that the administrator's page doesn't offer to try again.
      if (unsure > 0) return NextResponse.json({ error: `${sent} fick mejlet. ${lost}` }, { status: 409 })
      return NextResponse.json({ sent, total })
    } finally {
      await stopSending(id).catch(() => {}) // The mark also ends by itself.
    }
  } catch (error) {
    console.error('Notify:', error instanceof Error ? error.message : 'unknown error')
    return NextResponse.json({ error: 'Det gick inte. Försök igen om en stund.' }, { status: 502 })
  }
}
