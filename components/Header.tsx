"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { navigation, organizationInfo, trial } from "@/config/content"
import { Logo } from "./Logo"

/** Lets the browser open and close the menu by itself while scripts load, or if they fail. Older browsers need onClick. */
const menuCommand = (command: "show-modal" | "close") => ({ command, commandfor: "meny" })

export function Header() {
  const pathname = usePathname()
  const header = useRef<HTMLElement>(null)
  const menu = useRef<HTMLDialogElement>(null)
  // The start page opens with a link to the trial, so the button must not flash first.
  const [otherTrial, setOtherTrial] = useState(pathname === "/")

  // Close when the visitor has gone to another page, not before, so the page never flashes behind.
  const lastPath = useRef(pathname)
  useEffect(() => {
    // Not when the page has just loaded: the menu can be open already, because it works before the scripts have come.
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    menu.current?.close()
  }, [pathname])

  // One trial button at a time: this one hides while the page shows its own, or the link on the first screen.
  useEffect(() => {
    const visible = new Set<Element>()
    // On the start page the bars come down over the first button while it is still on the screen.
    const bars = [...document.querySelectorAll(".hero .window")]
    const isCovered = (button: Element) => {
      const { left, width, top } = button.getBoundingClientRect()
      const middle = left + width / 2
      // The foot of a bar rises at 30 degrees from its right corner.
      return bars
        .map((bar) => bar.getBoundingClientRect())
        .some((bar) => bar.left < middle && bar.right > middle && bar.bottom - (bar.right - middle) * 0.577 > top)
    }
    const update = () => setOtherTrial([...visible].some((button) => !isCovered(button)))
    const observer = new IntersectionObserver((entries) => {
      for (const { target, intersectionRatio } of entries) {
        if (intersectionRatio >= 0.9) visible.add(target)
        else visible.delete(target)
      }
      update()
    }, { threshold: 0.9, rootMargin: `-${header.current?.clientHeight ?? 0}px 0px 0px` })
    const buttons = document.querySelectorAll("main .btn-red, .hero-actions .link")
    buttons.forEach((button) => observer.observe(button))
    // The bars take their new place one frame after the scroll, so a jump would otherwise be measured too early.
    const afterStep = () => requestAnimationFrame(() => requestAnimationFrame(update))
    if (bars.length) addEventListener("scroll", afterStep, { passive: true })
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (buttons.length === 0) setOtherTrial(false)
    return () => {
      observer.disconnect()
      removeEventListener("scroll", afterStep)
    }
  }, [pathname])

  const linkProps = (href: string) => ({
    href,
    "aria-current": pathname === href ? ("page" as const) : undefined,
  })

  return (
    <header ref={header} className="header">
      <Link href="/" className="header-logo" aria-label={`${organizationInfo.shortName}, till startsidan`}>
        <Logo />
        <span className="header-name">{organizationInfo.shortName}</span>
      </Link>
      <nav className="header-nav" aria-label="Huvudmeny">
        {navigation.map((item) => <Link key={item.href} {...linkProps(item.href)}>{item.name}</Link>)}
      </nav>
      <Link href={trial.href} className="btn btn-red header-trial" data-hidden={otherTrial || undefined}>
        <span>{trial.shortLabel}</span>
      </Link>
      <button type="button" className="header-menu" aria-haspopup="dialog" {...menuCommand("show-modal")} onClick={() => menu.current?.showModal()}>
        Meny
      </button>
      {/* Without JavaScript the menu can't open, so css shows this instead. */}
      <a href="#sidor" className="header-menu">Meny</a>

      <dialog ref={menu} id="meny" className="menu" aria-label="Meny">
        <div className="menu-bars" aria-hidden="true">
          <i /><i /><i /><i />
        </div>
        <div className="menu-top">
          <Logo className="menu-logo" />
          <button type="button" className="header-menu" {...menuCommand("close")} onClick={() => menu.current?.close()}>
            Stäng
          </button>
        </div>
        <nav className="menu-links" aria-label="Meny">
          {navigation.map((item) => (
            <Link key={item.href} {...linkProps(item.href)} onClick={() => pathname === item.href && menu.current?.close()}>
              {item.name}
            </Link>
          ))}
        </nav>
        <Link href={trial.href} className="btn btn-red menu-trial" onClick={() => trial.href.startsWith(pathname) && pathname !== "/" && menu.current?.close()}>
          <span>{trial.label}</span>
        </Link>
      </dialog>
    </header>
  )
}
