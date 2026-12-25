import { organizationInfo } from "@/config/content"
import type { Activity } from "@/lib/activities"
import { formatDays, formatTime, TIME_ZONE } from "@/lib/activity-dates"

/** The form's fields as the browser gives them: days `2027-03-01`, times `10:00`, and `allDay` is "on" or empty. */
export interface Draft {
  title: string
  allDay: string
  start: string
  startTime: string
  /** Last day. Empty when the activity lasts one day. */
  end: string
  endTime: string
  location: string
  text: string
  image: string
  linkText: string
  link: string
}

const { hall, street, city } = organizationInfo.address

export const emptyDraft: Draft = {
  title: "", allDay: "", start: "", startTime: "", end: "", endTime: "",
  location: `${hall}, ${street}, ${city}`, text: "", image: "", linkText: "", link: "",
}

/** `2027-03-01 10:00:00` in Sweden, wherever the phone is. */
const swedish = (moment: string | number) => new Date(moment).toLocaleString("sv-SE", { timeZone: TIME_ZONE })

export function toDraft({ title, start, end, allDay, location, text, image, linkText, link }: Activity): Draft {
  const rest = { title, location, text, image, linkText, link }
  if (allDay) return { ...rest, allDay: "on", start, startTime: "", end: end === start ? "" : end, endTime: "" }
  const [day, time] = swedish(start).split(" ")
  const [lastDay, endTime] = swedish(end).split(" ")
  return {
    ...rest, allDay: "", start: day, startTime: time.slice(0, 5),
    end: lastDay === day ? "" : lastDay,
    endTime: Date.parse(end) === Date.parse(start) ? "" : endTime.slice(0, 5),
  }
}

/** What the API takes. A missing part gives a value that the API refuses with a message, never a guess. */
export function fromDraft({ allDay, start, startTime, end, endTime, ...rest }: Draft): Omit<Activity, "id"> {
  if (allDay) return { ...rest, allDay: true, start, end: end || start }
  return {
    ...rest, allDay: false, start: `${start}T${startTime}:00`,
    end: end || endTime ? `${end || start}T${endTime}:00` : "",
  }
}

/** A Swedish local time as an exact moment. */
function toMoment(local: string): string {
  const asUtc = Date.parse(`${local}Z`)
  return new Date(2 * asUtc - Date.parse(`${swedish(asUtc).replace(" ", "T")}Z`)).toISOString()
}

/** The activity as visitors would meet it, or null until the days and times make sense. */
export function toPreview(draft: Draft): Omit<Activity, "id"> | null {
  const { start, end: givenEnd, ...rest } = fromDraft(draft)
  const end = givenEnd || start
  // Date.parse() alone also accepts half a date, and then guesses a year.
  const isWhole = (value: string) => /^\d{4}-\d\d-\d\d(T\d\d:\d\d:00)?$/.test(value) && !Number.isNaN(Date.parse(value))
  if (!isWhole(start) || !isWhole(end) || end < start) return null
  return draft.allDay ? { ...rest, start, end } : { ...rest, start: toMoment(start), end: toMoment(end) }
}

/** `måndag 1 mars 2027, 10.00–15.00`. The year is left out when it is this year. */
export function formatWhen(activity: Pick<Activity, "start" | "end" | "allDay">, now = new Date()): string {
  const year = activity.end.slice(0, 4)
  const days = formatDays(activity) + (year === String(now.getFullYear()) ? "" : ` ${year}`)
  return [days, formatTime(activity)].filter(Boolean).join(", ")
}
