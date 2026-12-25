import { getActivities } from "@/lib/activities"

export type Props = { params: Promise<{ id: string }> }

/** Google's ids have only letters, digits and `_`. Anything else in the address, such as a broken `%E0`, is never an activity. */
export const canBeId = (id: string) => /^\w+$/.test(id)

/** The activity in the address, or undefined when it doesn't exist or is over. Throws when the calendar can't be read: see error.tsx. */
export async function findActivity({ params }: Props) {
  const { id } = await params
  if (!canBeId(id)) return undefined
  const activities = await getActivities()
  if (!activities) throw new Error("The calendar could not be read")
  return activities.find((activity) => activity.id === id)
}
