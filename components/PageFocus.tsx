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
  /** The link followed last on each page. The content is drawn again after Back, so there it is the link's number. */
  const followed = useRef(new Map<string, HTMLElement | number>())

  useEffect(() => {
    const onClick = ({ target }: MouseEvent) => {
      wentBack.current = false
      const link = target instanceof Element && target.closest("a")
      if (!link) return
      const number = linksInContent().indexOf(link)
      followed.current.set(location.pathname, number < 0 ? link : number)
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
    const content = document.getElementById("innehall")
    const last = wentBack.current ? followed.current.get(location.pathname) : undefined
    const link = typeof last === "number" ? linksInContent()[last] : last
    // The menu has closed, so its button stands in for its links.
    const target = link?.closest("dialog") ? document.querySelector<HTMLElement>("button.header-menu") : link
    target?.focus({ preventScroll: true })
    if (document.activeElement === target) return
    content?.focus({ preventScroll: true })
    // The trial button in the header is hidden until it is known that the page shows no other, so give it a second.
    let [frame, left] = [0, 60]
    const tryAgain = () => {
      if (!target || document.activeElement !== content || left-- === 0) return
      target.focus({ preventScroll: true })
      frame = requestAnimationFrame(tryAgain)
    }
    tryAgain()
    return () => cancelAnimationFrame(frame)
  }, [pathname])

  return null
}
