"use client"

import { useState } from "react"
import { activityPage } from "@/config/content"

/** The phone's own share menu, or else a copy of the link. */
export function Share({ title }: { title: string }) {
  const [answer, setAnswer] = useState("")

  async function share() {
    const url = location.origin + location.pathname
    try {
      if (navigator.share) return await navigator.share({ title, url })
      await navigator.clipboard.writeText(url)
      setAnswer(activityPage.shared)
    } catch (error) {
      // AbortError: the visitor closed the menu.
      if ((error as Error).name !== "AbortError") setAnswer(`${activityPage.notShared} ${url}`)
    }
  }

  return (
    <>
      <button type="button" className="link activity-share" onClick={share}>{activityPage.share}</button>
      <p role="status" className="activity-answer">{answer}</p>
    </>
  )
}
