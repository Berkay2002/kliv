import Link from "next/link"
import { PageHead } from "@/components/PageHead"
import { activityPage } from "@/config/content"

export const metadata = { title: activityPage.notFound.title }

export default function ActivityNotFound() {
  return (
    <PageHead {...activityPage.notFound}>
      <p><Link href="/lovaktiviteter" className="link">{activityPage.all}</Link></p>
    </PageHead>
  )
}
