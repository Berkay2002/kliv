import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PageHead } from "@/components/PageHead"
import { formatDays, getActivities } from "@/lib/activities"
import { pageMetadata } from "@/lib/metadata"

// The calendar can change at any time.
export const revalidate = 300

type Props = { params: Promise<{ id: string }> }

async function findActivity({ params }: Props) {
  const id = decodeURIComponent((await params).id)
  return (await getActivities())?.find((activity) => activity.id === id)
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const activity = await findActivity(props)
  if (!activity) return {}
  return pageMetadata({ title: activity.title, description: `${formatDays(activity)}. ${activity.location}`, path: `/aktivitet/${encodeURIComponent(activity.id)}` })
}

// shortcut: only the top of the page, until the page itself is built.
export default async function ActivityPage(props: Props) {
  const activity = await findActivity(props)
  if (!activity) notFound()
  return <PageHead title={activity.title} text={formatDays(activity)} />
}
