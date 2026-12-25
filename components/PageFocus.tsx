"use client"

import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"

const linksInContent = () => [...document.querySelectorAll<HTMLElement>("main a")]

/**
 * Moves the focus with the visitor, as a browser does between pages without JavaScript: to the content of a new page, and after
 * Back to the link they followed. Else the next Tab starts from the footer, or from the top of a long list.
 */
export function PageFocus() {
  const pathname = usePathname()
  const lastPath = useRef(pathname)
  const wentBack = useRef(false)
  /** Which of its links was followed last, for each page. */
  const followed = useRef(new Map<string, number>())

  useEffect(() => {
    const onClick = ({ target }: MouseEvent) => {
      wentBack.current = false
      const link = target instanceof Element && target.closest<HTMLElement>("main a")
      if (link) followed.current.set(location.pathname, linksInContent().indexOf(link))
    }
    const onPopState = () => {
      wentBack.current = true
    }
    addEventListener("click", onClick, true)
    addEventListener("popstate", onPopState)
    return () => {
      removeEventListener("click", onClick, true)
      removeEventListener("popstate", onPopState)
    }
  }, [])

  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    // The browser goes to the part of the page that the address names.
    if (location.hash && !wentBack.current) return
    const link = wentBack.current && linksInContent()[followed.current.get(location.pathname) ?? -1]
    ;(link || document.getElementById("innehall"))?.focus({ preventScroll: true })
  }, [pathname])

  return null
}
