import { dayOf, daysAndHours, lastMoment } from "@/lib/activity-dates"
import { shortPlace } from "@/lib/activity-facts"
import { shareImage } from "@/lib/share-image"
import { shortDate } from "@/lib/week"
import { findActivity, type Props } from "../find"

// Drawn once and kept, like the page.
export const dynamic = "force-static"
export const revalidate = 300

/** The picture that chats show with a link to an activity that has no photo. */
export async function GET(_: Request, props: Props) {
  const activity = await findActivity(props)
  if (!activity) return new Response(null, { status: 404 })
  const { title, location, start } = activity
  const last = lastMoment(activity)
  const when = daysAndHours(activity).join(" ").trim()
  return shareImage({
    title,
    facts: [when[0].toUpperCase() + when.slice(1), shortPlace(location)].filter(Boolean),
    days: (dayOf(start) === dayOf(last) ? [start] : [start, last]).map(shortDate),
  })
}
