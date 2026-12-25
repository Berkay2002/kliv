import type { Metadata } from "next"
import { JsonLd } from "@/components/JsonLd"
import { activityPage, holidayPage } from "@/config/content"
import { daysAndHours, getActivities, type Activity } from "@/lib/activities"
import { factLine } from "@/lib/activity-facts"
import { holidayImage, pageMetadata } from "@/lib/metadata"
import { activityData, breadcrumbData } from "@/lib/structured-data"
import { ActivityArticle } from "./ActivityArticle"
import { findActivity, type Props } from "./find"
import ActivityNotFound from "./not-found"

// The calendar can change at any time.
export const revalidate = 300

/** Makes the pages static, so that the last good one stays when the calendar is down. New activities get theirs on the first visit. */
export const generateStaticParams = async () => ((await getActivities()) ?? []).map(({ id }) => ({ id }))

const pathOf = ({ id }: Activity) => `/aktivitet/${encodeURIComponent(id)}`

export async function generateMetadata(props: Props): Promise<Metadata> {
  const activity = await findActivity(props)
  if (!activity) return { title: activityPage.notFound.title, robots: { index: false } }
  const { title, location, text, image } = activity
  const facts = [daysAndHours(activity).join(" ").trim(), factLine(activity).replace(/\.$/, ""), location, text.replace(/\s+/g, " ")].filter(Boolean).join(". ")
  const description = facts[0].toUpperCase() + facts.slice(1)
  return pageMetadata({
    title,
    description: description.length > 160 ? `${description.slice(0, 157).replace(/\s\S*$/, "")} …` : description,
    path: pathOf(activity),
    // Through our own image service, because an uploaded picture can be too heavy for the apps that show links.
    image: image ? { url: `/_next/image?url=${encodeURIComponent(image)}&w=1200&q=75`, alt: title } : activity.price === "0" ? holidayImage : undefined, // That picture says "Gratis".
  })
}

export default async function ActivityPage(props: Props) {
  const activity = await findActivity(props)
  // Old mails and shared links end here. notFound() would send an empty page that only JavaScript can fill.
  if (!activity) return <ActivityNotFound />
  const data = activityData(activity)

  return (
    <ActivityArticle activity={activity} path={pathOf(activity)}>
      {data && <JsonLd data={data} />}
      <JsonLd data={breadcrumbData([holidayPage.titleWhenPriced, "/lovaktiviteter"], [activity.title, pathOf(activity)])} />
    </ActivityArticle>
  )
}
