import { NextResponse } from 'next/server'
import { toActivity } from '@/lib/activities'
import { requireAdminAuth } from '@/lib/admin-auth'
import { listEvents } from '@/lib/google'
import { mailSubscribers } from '@/lib/newsletter'
import { decideEvent, reopenEvent } from '@/lib/subscribers'

export const maxDuration = 60

/** The administrator's decision about a new activity: `{ id, send: true }` mails the subscribers, `send: false` does not. */
export async function POST(request: Request) {
  const denied = await requireAdminAuth()
  if (denied) return denied

  const { id, send } = ((await request.json().catch(() => null)) ?? {}) as { id?: unknown; send?: unknown }
  if (typeof id !== 'string' || !id || typeof send !== 'boolean') {
    return NextResponse.json({ error: 'Något saknas. Ladda om sidan.' }, { status: 400 })
  }

  try {
    const event = send ? (await listEvents()).find(item => item.id === id) : undefined
    if (send && !event) return NextResponse.json({ error: 'Aktiviteten finns inte längre i kalendern.' }, { status: 404 })
    if (!(await decideEvent(id))) return NextResponse.json({ error: 'Det här är redan klart.' }, { status: 409 })
    if (!event) return NextResponse.json({ sent: 0, total: 0 })

    const result = await mailSubscribers(toActivity(event)).catch(() => null)
    if (!result || (result.total > 0 && result.sent === 0)) {
      await reopenEvent(id)
      return NextResponse.json({ error: 'Inget mejl kunde skickas. Försök igen senare.' }, { status: 502 })
    }
    return NextResponse.json(result)
  } catch (error) {
    console.error('Notify:', error instanceof Error ? error.message : 'unknown error')
    return NextResponse.json({ error: 'Det gick inte. Försök igen om en stund.' }, { status: 502 })
  }
}
