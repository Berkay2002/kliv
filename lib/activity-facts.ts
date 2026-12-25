import type { Activity } from './activities'

// What a parent asks first, read from the words the club wrote. Its own file, so that the browser can use it too.

type Words = Pick<Activity, 'title' | 'text'>

/** All holiday activities are free, unless the club has written a price such as "50 kr". */
export const isFree = ({ title, text }: Words) => !/[1-9][\d\s.,]*(?:kr|kronor|sek|:-)(?!\p{L})/iu.test(`${title}\n${text}`)

// "Från 10 år får barn komma själva" is about something else than who can come, so what follows counts too.
const AGES = [
  /(?<![\d\p{L}])(?:mellan\s)?\d{1,2}\s?(?:[-–]|till|och)\s?\d{1,2}\s?år(?!\p{L}|\s+(?:sedan|behöver|måste|ska))/giu, // 7–12 år
  /(?<!\p{L})(?:från|upp till)\s\d{1,2}\s?år(?!\p{L}|\s+(?:sedan|behöver|måste|ska|får|kan))/giu, // från 7 år
  /(?<!\p{L})(?:åk|årskurs|klass)\s?\d(?:\s?(?:[-–]|till|och)\s?\d)?(?!\d|\s+(?:behöver|måste|ska))/giu, // åk 4–6
]

/** `7–12 år`, `Från 7 år` or `Åk 4–6`, in the club's own words. Empty when the activity doesn't say. */
export function ageOf({ title, text }: Words): string {
  const words = `${title}\n${text}`
  const ages = AGES.map(pattern => words.match(pattern)).find(Boolean) ?? []
  const tidy = (age: string) => age.toLowerCase().replace(/^mellan (\d+) och /, '$1–').replace(/(\d)\s?(?:-|–|till)\s?(?=\d)/, '$1–')
  const all = [...new Set(ages.map(tidy))].join(', ')
  return all && all[0].toUpperCase() + all.slice(1)
}

/** Kärsbyhallen, whose address and way from the metro we know. */
export const isOwnHall = (place: string) => /kärsbyhallen|tomtbergavägen 370a/i.test(place)

/** True only when the club has written so. */
export const needsNoSignup = ({ title, text }: Words) =>
  /(?:behöver|måste) (?:inte|ej) (?:för)?anmäla|ingen (?:för)?anmälan (?:behövs|krävs)|(?:för)?anmälan (?:behövs|krävs) (?:inte|ej)/i.test(`${title}\n${text}`)
