import { PageHead } from "@/components/PageHead"
import { holidayPage } from "@/config/content"
import { pageMetadata } from "@/lib/metadata"

export const metadata = pageMetadata({ ...holidayPage.search, path: "/lovaktiviteter" })

// shortcut: only the top of the page, until the page itself is built.
export default function HolidayPage() {
  return <PageHead title={holidayPage.title} text={holidayPage.text} photo={holidayPage.photo} />
}
