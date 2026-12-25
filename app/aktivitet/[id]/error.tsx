"use client"

import Link from "next/link"
import { PageHead } from "@/components/PageHead"
import { activityPage } from "@/config/content"

/** The calendar is down, and nobody has opened this page before. The answer is 500, so search engines come back later. */
export default function ActivityUnavailable() {
  return (
    <PageHead {...activityPage.unavailable}>
      <title>{`${activityPage.unavailable.title} | Kliv IF`}</title>
      <p><Link href="/lovaktiviteter" className="link">{activityPage.all}</Link></p>
    </PageHead>
  )
}
