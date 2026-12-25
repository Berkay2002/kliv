"use client"

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next"

/** The token on /avsluta belongs to one reader, so it never goes into the statistics. */
function withoutToken(event: BeforeSendEvent) {
  const url = new URL(event.url)
  url.searchParams.delete("token")
  return { ...event, url: url.href }
}

export const VisitCounter = () => <Analytics beforeSend={withoutToken} />
