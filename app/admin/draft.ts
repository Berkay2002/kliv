import { organizationInfo } from "@/config/content"
import type { Activity } from "@/lib/activities"
import { readFacts } from "@/lib/activity-facts"
import { formatDays, formatTime, isWholeDate, TIME_ZONE } from "@/lib/activity-dates"
import { isSafeLink } from "@/lib/site"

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
  age: string
  price: string
  signup: string
  text: string
  image: string
  linkText: string
  link: string
}

const { hall, street, city } = organizationInfo.address

export const emptyDraft: Draft = {
  title: "", allDay: "", start: "", startTime: "", end: "", endTime: "",
  location: `${hall}, ${street}, ${city}`, age: "", price: "", signup: "", text: "", image: "", linkText: "", link: "",
}

/** `2027-03-01 10:00:00` in Sweden, wherever the phone is. */
const swedish = (moment: string | number) => new Date(moment).toLocaleString("sv-SE", { timeZone: TIME_ZONE })

export function toDraft({ title, start, end, allDay, location, age, price, signup, text, image, linkText, link }: Activity): Draft {
  const rest = { title, location, age, price, signup, text, image, linkText, link }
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
export function fromDraft({ allDay, start, startTime, end, endTime, location, ...others }: Draft): Omit<Activity, "id"> {
  const facts = readFacts(others)
  const rest = { ...others, age: facts.age || others.age, price: facts.price || others.price, location: location.replace(/\s+/g, " ").trim() }
  if (allDay) return { ...rest, allDay: true, start, end: end || start }
  return {
    ...rest, allDay: false, start: `${start}T${startTime}:00`,
    end: end || endTime ? `${end || start}T${endTime}:00` : "",
  }
}

/** Whether both would save the same thing. Extra space doesn't count, because the calendar changes it. */
export function isSame(one: Draft, other: Draft): boolean {
  const [a, b] = [one, other].map((draft) => {
    const { title, start, end, allDay, location, age, price, signup, text, image, linkText, link } = fromDraft(draft)
    return [title, start, end || start, allDay, location, age, price, signup, text, image, linkText, link].map((value) => String(value).replace(/\s+/g, " ").trim())
  })
  return a.every((value, i) => value === b[i])
}

/** A Swedish local time as an exact moment. */
function toMoment(local: string): string {
  const asUtc = Date.parse(`${local}Z`)
  return new Date(2 * asUtc - Date.parse(`${swedish(asUtc).replace(" ", "T")}Z`)).toISOString()
}

/** The activity as visitors would meet it, or null until the days and times make sense. Without what can't be saved. */
export function toPreview(draft: Draft): Omit<Activity, "id"> | null {
  const { start, end: givenEnd, ...rest } = fromDraft(draft)
  const end = givenEnd || start
  if (![start, end].every((value) => isWholeDate(value, rest.allDay)) || end < start) return null
  const whole = { ...rest, ...readFacts(rest), title: rest.title || "Namn saknas", text: rest.text.trim(), link: rest.linkText && isSafeLink(rest.link) ? rest.link : "" }
  return draft.allDay ? { ...whole, start, end } : { ...whole, start: toMoment(start), end: toMoment(end) }
}

/** `måndag 1 mars 2027, 10.00–15.00`. The year is left out when it is this year. */
export function formatWhen(activity: Pick<Activity, "start" | "end" | "allDay">, now = new Date()): string {
  const year = activity.end.slice(0, 4)
  const days = formatDays(activity) + (year === String(now.getFullYear()) ? "" : ` ${year}`)
  return [days, formatTime(activity)].filter(Boolean).join(", ")
}
