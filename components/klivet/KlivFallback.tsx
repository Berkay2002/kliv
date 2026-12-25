"use client"

import { useEffect } from "react"

/**
 * Browsers without CSS scroll timelines (Firefox, Safari before 26) get the same keyframes from here:
 * the animations are paused, and --p on each [data-kliv] section moves them (see klivet.css).
 */
export function KlivFallback() {
  useEffect(() => {
    if (CSS.supports("animation-timeline", "view()")) return
    const sections = [...document.querySelectorAll<HTMLElement>("[data-kliv]")]
    document.documentElement.dataset.klivJs = ""
    let frame = 0
    const update = () => {
      frame = 0
      const view = window.innerHeight
      for (const section of sections) {
        const { top, height } = section.getBoundingClientRect()
        const head = parseFloat(getComputedStyle(section).scrollMarginTop) || 0
        const pinned = getComputedStyle(section).getPropertyValue("--fas").trim() === "contain"
        const p = pinned ? (head - top) / Math.max(1, height - view + head) : (view - top) / (view - head + height)
        section.style.setProperty("--p", String(Math.min(1, Math.max(0, p))))
      }
    }
    const request = () => {
      frame ||= requestAnimationFrame(update)
    }
    update()
    addEventListener("scroll", request, { passive: true })
    addEventListener("resize", request)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener("scroll", request)
      removeEventListener("resize", request)
      delete document.documentElement.dataset.klivJs
    }
  }, [])
  return null
}
