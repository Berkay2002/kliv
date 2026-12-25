import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/JsonLd"
import { activityPage, holidayPage } from "@/config/content"
import { formatDays, formatTime, getActivities, type Activity } from "@/lib/activities"
import { holidayImage, pageMetadata } from "@/lib/metadata"
import { activityData, breadcrumbData } from "@/lib/structured-data"
import { ActivityArticle } from "./ActivityArticle"
import { findActivity, type Props } from "./find"

// The calendar can change at any time.
export const revalidate = 300

/** Makes the pages static, so that the last good one stays when the calendar is down. New activities get theirs on the first visit. */
export const generateStaticParams = async () => ((await getActivities()) ?? []).map(({ id }) => ({ id }))

const pathOf = ({ id }: Activity) => `/aktivitet/${encodeURIComponent(id)}`
const when = (activity: Activity) => [formatDays(activity), formatTime(activity)].filter(Boolean).join(" kl. ")

export async function generateMetadata(props: Props): Promise<Metadata> {
  const activity = await findActivity(props)
  if (!activity) return { title: activityPage.notFound.title }
  const { title, location, text, image } = activity
  const description = [when(activity), location, activityPage.free, text.replace(/\s+/g, " ")].filter(Boolean).join(". ")
  return pageMetadata({
    title,
    description: description.length > 160 ? `${description.slice(0, 157).replace(/\s\S*$/, "")} …` : description,
    path: pathOf(activity),
    // Through our own image service, because an uploaded picture can be too heavy for the apps that show links.
    image: image ? { url: `/_next/image?url=${encodeURIComponent(image)}&w=1200&q=75`, alt: title } : holidayImage,
  })
}

export default async function ActivityPage(props: Props) {
  const activity = await findActivity(props)
  if (!activity) notFound()

  return (
    <ActivityArticle activity={activity} path={pathOf(activity)}>
      <JsonLd data={activityData(activity)} />
      <JsonLd data={breadcrumbData([holidayPage.title, "/lovaktiviteter"], [activity.title, pathOf(activity)])} />
    </ActivityArticle>
  )
}
