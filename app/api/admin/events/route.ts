import { after, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { isAllowedImage, isSafeLink, toActivity, toCalendarEvent, type Activity } from '@/lib/activities'
import { readFacts } from '@/lib/activity-facts'
import { isTooFar, isWholeDate, TIME_ZONE, tooFar } from '@/lib/activity-dates'
import { requireAdminAuth } from '@/lib/admin-auth'
import { CalendarError, createEvent, deleteEvent, listEvents, seriesId, updateEvent } from '@/lib/google'
import { openPages } from '@/lib/open-pages'
import { countMailed, countSubscribers, getPendingEventIds } from '@/lib/subscribers'

/** What GET answers. `subscribers` is null when the subscriber storage can't be reached. */
export interface AdminOverview {
  activities: (Activity & {
    /** Waits for the decision about a mail. */
    pending: boolean
    /** How many already have that mail, when only some of the mails could be sent. */
    mailed: number
  })[]
  subscribers: number | null
}

/** The administrator often looks at the site next, and must find the activity as it is now. */
function showOnSite(request: Request, id: string) {
  const page = `/aktivitet/${encodeURIComponent(id)}`
  revalidateTag('activities', 'max')
  // Its own page at once, because the message after a save leads there. The others keep the old one until there is a new.
  revalidatePath(page)
  // Not `siteUrl`: a save on someone's own computer must not call the live site.
  after(() => openPages(new URL(request.url).origin, page))
}

function failed(error: unknown) {
  console.error('Admin calendar:', error instanceof Error ? error.message : 'unknown error')
  const status = error instanceof CalendarError ? error.status : 500
  if (status === 404 || status === 410) return NextResponse.json({ error: 'Aktiviteten finns inte längre i kalendern.' }, { status: 404 })
  if (status === 403) return NextResponse.json({ error: 'Webbplatsen får inte ändra i kalendern. Dela kalendern med tjänstekontot.' }, { status: 502 })
  return NextResponse.json({ error: 'Kalendern svarar inte. Försök igen om en stund.' }, { status: 502 })
}

/** The number of mails sent so far for each event that waits. */
async function getPending() {
  return new Map(await Promise.all([...(await getPendingEventIds())].map(async id => [id, await countMailed(id)] as const)))
}

export async function GET() {
  const denied = await requireAdminAuth()
  if (denied) return denied

  try {
    const [events, storage] = await Promise.all([
      listEvents(),
      Promise.all([getPending(), countSubscribers()]).catch(() => null),
    ])
    const [pending, subscribers] = storage ?? [new Map<string, number>(), null]
    return NextResponse.json({
      // delete() is true only for the first day of a series, so one weekly activity asks one question.
      activities: events.map(event => {
        const mailed = pending.get(seriesId(event.id)) ?? 0
        return { ...toActivity(event), mailed, pending: pending.delete(seriesId(event.id)) }
      }),
      subscribers,
    } satisfies AdminOverview)
  } catch (error) {
    return failed(error)
  }
}

/** Checks what the form sent. Gives the activity, or an error per field. */
function readActivity(body: Record<string, unknown>): { activity: Omit<Activity, 'id'> } | { errors: Record<string, string> } {
  const text = (name: string) => (typeof body[name] === 'string' ? body[name].trim() : '')
  const allDay = body.allDay === true
  const start = text('start')
  const typed = { age: text('age'), price: text('price'), signup: text('signup') }
  const activity = {
    ...readFacts(typed),
    title: text('title'), start, end: text('end') || start, allDay, location: text('location'),
    text: text('text'), image: text('image'), linkText: text('linkText'), link: text('link'),
  }

  const errors: Record<string, string> = {}
  /** The day and its time are two fields, so each gets its own message. */
  const check = (name: 'start' | 'end', value: string) => {
    if (isWholeDate(value, allDay)) return
    const [day, time = ''] = allDay ? [value] : value.split('T')
    const isDay = isWholeDate(day, true)
    if (!isDay) errors[name] = 'Välj en dag.'
    if (!allDay && (isDay || !/^\d\d:\d\d:00$/.test(time))) errors[`${name}Time`] = 'Välj en tid.'
  }
  const isRight = () => !['start', 'startTime', 'end', 'endTime'].some(name => errors[name])
  if (!activity.title) errors.title = 'Skriv ett namn på aktiviteten.'
  check('start', activity.start)
  // The end is optional: without one it is the same as the start.
  if (text('end')) check('end', activity.end)
  // Without a last day the form sends the first one, which can be missing.
  if (errors.start && activity.end.startsWith('T')) delete errors.end
  const [startDay, endDay] = [activity.start, activity.end].map(value => value.slice(0, 10))
  if (isRight() && activity.end < activity.start) errors[endDay < startDay ? 'end' : 'endTime'] = 'Aktiviteten kan inte sluta innan den börjar.'
  if (isRight() && isTooFar(startDay)) errors.start = tooFar
  if (isRight() && isTooFar(endDay)) errors.end = tooFar
  // Such an activity would be saved and then never be seen, not even in the administrator's list.
  const now = new Date().toLocaleString('sv-SE', { timeZone: TIME_ZONE }).replace(' ', 'T')
  if (isRight() && activity.end < now.slice(0, activity.end.length)) {
    const name = endDay < now.slice(0, 10) ? (endDay === startDay ? 'start' : 'end') : activity.end === activity.start ? 'startTime' : 'endTime'
    errors[name] = 'Den tiden har redan varit.'
  }
  if (!activity.location) errors.location = 'Skriv var aktiviteten är.'
  if (typed.age && !activity.age) errors.age = 'Skriv till exempel 7–12, från 7 eller alla barn.'
  if (typed.price && !activity.price) errors.price = 'Skriv bara hela kronor. Skriv 0 om det är gratis.'
  if (!activity.text) errors.text = 'Skriv vad som händer.'
  if (activity.image && !isAllowedImage(activity.image)) errors.image = 'Bilden måste laddas upp här eller finnas på webbplatsen.'
  if (activity.link && !isSafeLink(activity.link)) errors.link = 'Länken måste börja med https:// eller /.'
  if (activity.linkText && !activity.link) errors.link = 'Skriv vart knappen ska leda.'
  if (activity.link && !activity.linkText) errors.linkText = 'Skriv vad som ska stå på knappen.'
  return Object.keys(errors).length > 0 ? { errors } : { activity }
}

async function save(request: Request, write: (activity: Omit<Activity, 'id'>, id: string) => Promise<{ id: string }>, isId: RegExp) {
  const denied = await requireAdminAuth()
  if (denied) return denied

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const id = typeof body?.id === 'string' ? body.id : ''
  if (!body || !isId.test(id)) return NextResponse.json({ error: 'Något saknas. Ladda om sidan.' }, { status: 400 })

  const result = readActivity(body)
  if ('errors' in result) return NextResponse.json({ error: 'Rätta fälten som är markerade.', errors: result.errors }, { status: 400 })
  try {
    const saved = await write(result.activity, id)
    showOnSite(request, saved.id)
    return NextResponse.json({ ok: true, id: saved.id })
  } catch (error) {
    return failed(error)
  }
}

export const POST = (request: Request) => save(request, (activity, id) => createEvent({ id, ...toCalendarEvent(activity) }), /^[0-9a-f]{32}$/)
export const PUT = (request: Request) => save(request, (activity, id) => updateEvent(id, toCalendarEvent(activity)), /./)

export async function DELETE(request: Request) {
  const denied = await requireAdminAuth()
  if (denied) return denied

  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Något saknas. Ladda om sidan.' }, { status: 400 })
  try {
    await deleteEvent(id)
    showOnSite(request, id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return failed(error)
  }
}
