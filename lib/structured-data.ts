import { organizationInfo } from '@/config/content'
import type { Activity } from './activities'
import { isOwnHall } from './activity-facts'
import { siteUrl } from './site'

const { name, organizationNumber, foundedDate, address, contact, socialMedia } = organizationInfo
const clubId = `${siteUrl}/#klubben`

const hall = {
  '@type': 'PostalAddress',
  streetAddress: address.street,
  postalCode: address.postalCode,
  addressLocality: address.city,
  addressCountry: 'SE',
}

/** What search engines need to know about the club. Used on the first page. */
export const clubData = {
  '@context': 'https://schema.org',
  '@type': 'SportsClub',
  '@id': clubId,
  name,
  alternateName: 'Kliv IF',
  url: siteUrl,
  logo: `${siteUrl}/icon-512x512.png`,
  image: `${siteUrl}/opengraph-image.png`,
  email: contact.email,
  foundingDate: foundedDate,
  taxID: organizationNumber,
  address: hall,
  geo: { '@type': 'GeoCoordinates', latitude: 59.24471, longitude: 17.81015 }, // The hall, from OpenStreetMap.
  sameAs: Object.values(socialMedia),
}

/** The address, but only when the place says it: `Folkets hus, Borgvägen 1, 145 68 Norsborg`. */
function addressIn(place: string) {
  if (isOwnHall(place)) return hall
  const streetAddress = /[\p{L} -]*(?:väg|gat|gränd|stig|torg|backe|allé)\p{L}* \d+(?: ?[a-z]\b)?/iu.exec(place)?.[0].trim()
  const [, postalCode, addressLocality] = /\b(\d{3} ?\d\d) (\p{L}[\p{L} -]*)/u.exec(place) ?? []
  return streetAddress && { '@type': 'PostalAddress', streetAddress, postalCode, addressLocality, addressCountry: 'SE' }
}

/** One holiday activity with a known place, on its own page. */
export const activityData = (activity: Activity) => ({
  '@context': 'https://schema.org',
  '@type': 'Event',
  name: activity.title,
  description: activity.text || undefined,
  startDate: activity.start,
  // Without a known end, the end is the same moment as the start. A whole day does end that day.
  endDate: activity.allDay || activity.end !== activity.start ? activity.end : undefined,
  eventStatus: 'https://schema.org/EventScheduled',
  eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
  // Only when the club has filled in a price.
  isAccessibleForFree: activity.price ? activity.price === '0' : undefined,
  offers: activity.price ? { '@type': 'Offer', price: Number(activity.price), priceCurrency: 'SEK' } : undefined,
  url: `${siteUrl}/aktivitet/${encodeURIComponent(activity.id)}`,
  image: activity.image ? new URL(activity.image, siteUrl).href : undefined,
  location: {
    '@type': 'Place',
    name: activity.location.split(',')[0],
    address: addressIn(activity.location),
  },
  organizer: { '@type': 'SportsClub', '@id': clubId, name, url: siteUrl },
})

/** The way from the first page to this page, given as [name, path] pairs. */
export const breadcrumbData = (...steps: [name: string, path: string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Hem', ''], ...steps].map(([stepName, path], index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: stepName,
    item: `${siteUrl}${path}`,
  })),
})
