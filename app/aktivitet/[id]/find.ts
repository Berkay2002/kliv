import { getActivities } from "@/lib/activities"

export type Props = { params: Promise<{ id: string }> }

/** The activity in the address, or undefined when it doesn't exist or is over. Throws when the calendar can't be read: see error.tsx. */
export async function findActivity({ params }: Props) {
  const id = decodeURIComponent((await params).id)
  const activities = await getActivities()
  if (!activities) throw new Error("The calendar could not be read")
  return activities.find((activity) => activity.id === id)
}
