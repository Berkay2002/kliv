import { activityPage, organizationInfo } from '@/config/content'
import type { Activity } from './activities'

// What a parent asks first. Its own file, so that the browser can use it too.
// Only what the club has filled in is shown. Nothing is guessed from the text, which is about so much else.

type Facts = Pick<Activity, 'age' | 'price' | 'signup'>

function readAge(typed: string): string {
  if (/^alla( barn)?$/i.test(typed)) return 'alla barn'
  const [, youngest] = /^från\s*(\d{1,2})(?:\s*år)?$/i.exec(typed) ?? []
  if (youngest) return `från ${Number(youngest)}`
  const [, from, to] = /^(\d{1,2})\s*(?:[-–—]|till)\s*(\d{1,2})(?:\s*år)?$/i.exec(typed) ?? []
  return Number(from) < Number(to) ? `${Number(from)}-${Number(to)}` : ''
}

function readPrice(typed: string): string {
  if (/^gratis$/i.test(typed)) return '0'
  const [, kronor] = /^(\d{1,5}|\d{1,2}\s\d{3})(?:\s*(?:kr|kronor|:-))?$/i.exec(typed) ?? []
  return kronor ? String(Number(kronor.replace(/\s/, ''))) : ''
}

/** The three facts in the form that the calendar keeps. One that isn't filled in, or can't be read, is empty. */
export const readFacts = ({ age, price, signup }: Facts): Facts => ({
  age: readAge(age.trim()),
  price: readPrice(price.trim()),
  signup: ['no', 'yes'].includes(signup) ? signup : '',
})

/** One such activity, and the pages can't say that all of them are free. */
export const costsMoney = ({ price }: Pick<Facts, 'price'>) => Number(price) > 0

/** `7–12 år. Gratis. Anmälan behövs inte.` or `Från 7 år.` No line ends inside "7–12 år" or before "inte". Empty when the club has filled in nothing. */
export function factLine({ age, price, signup }: Facts): string {
  const texts = activityPage.facts
  return [
    age === 'alla barn' ? texts.allAges : age && `${age.replace(/[-–]/, '\u2060–\u2060').replace('från', texts.from)} ${texts.years}`,
    price === '0' ? texts.free : price && `${texts.costs} ${Number(price).toLocaleString('sv-SE')} kr`,
    signup && (signup === 'no' ? texts.noSignup : texts.signup),
  ].filter(Boolean).map(fact => `${fact}.`).join(' ').replace(/(?<=\d) (?=år|kr)| (?=inte\.)/g, '\u00a0')
}

const { hall, street, postalCode, city } = organizationInfo.address
const OWN_HALL = new RegExp(`^${hall}(?:[\\s,]+(?:${street}|${postalCode}|${city}|Sverige))*[\\s,]*$`, 'i')
/** Kärsbyhallen and nothing more than its own address: "bakom Kärsbyhallen" is another place, with another way there. */
export const isOwnHall = (place: string) => OWN_HALL.test(place.trim())
/** Where there is little room: our own hall without its address, which stands on the activity's page. */
export const shortPlace = (place: string) => isOwnHall(place) ? hall : place
