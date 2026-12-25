"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"

/**
 * Browsers without CSS scroll timelines (Firefox, Safari before 26) get the same keyframes from here:
 * the animations are paused, and --progress on each [data-step] section moves them (see globals.css).
 */
export function StepFallback() {
  const pathname = usePathname()
  useEffect(() => {
    if (CSS.supports("animation-timeline", "view()")) return
    const root = document.documentElement
    const sections = [...document.querySelectorAll<HTMLElement>("[data-step]")]
    root.dataset.stepJs = ""
    let frame = 0
    const update = () => {
      frame = 0
      const view = window.innerHeight
      const head = document.querySelector(".header")?.clientHeight ?? 0
      for (const section of sections) {
        const { top, height } = section.getBoundingClientRect()
        const pinned = getComputedStyle(section).getPropertyValue("--phase").trim() === "contain"
        const progress = pinned ? (head - top) / Math.max(1, height - view + head) : (view - top) / (view - head + height)
        section.style.setProperty("--progress", String(Math.min(1, Math.max(0, progress))))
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
      delete root.dataset.stepJs
    }
  }, [pathname])
  return null
}
