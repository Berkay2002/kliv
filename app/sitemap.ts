import type { MetadataRoute } from 'next'
import { getActivities } from '@/lib/activities'
import { siteUrl } from '@/lib/site'

export const revalidate = 300

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const activities = (await getActivities()) ?? []
  return [
    ...['', '/judo', '/lovaktiviteter', '/om-oss', '/kontakta-oss', '/integritetspolicy', '/villkor'],
    ...activities.map(({ id }) => `/aktivitet/${encodeURIComponent(id)}`),
  ].map(path => ({ url: `${siteUrl}${path}` }))
}
