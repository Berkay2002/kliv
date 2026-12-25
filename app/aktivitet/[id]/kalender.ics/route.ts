import { calendarFile } from "@/lib/calendar-file"
import { findActivity, type Props } from "../find"

export async function GET(_: Request, props: Props) {
  try {
    const activity = await findActivity(props)
    if (!activity) return new Response(null, { status: 404 })
    return new Response(calendarFile(activity), { headers: { "Content-Type": "text/calendar; charset=utf-8" } })
  } catch {
    return new Response(null, { status: 503 })
  }
}
