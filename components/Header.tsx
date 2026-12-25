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
  const menu = useRef<HTMLDialogElement>(null)
  // The start page opens with a big trial button, so the small one must not flash first.
  const [otherTrial, setOtherTrial] = useState(pathname === "/")

  // Close when the visitor has gone to another page, not before, so the page never flashes behind.
  const lastPath = useRef(pathname)
  useEffect(() => {
    // Not when the page has just loaded: the menu can be open already, because it works before the scripts have come.
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    menu.current?.close()
    // Focus would stay on the link in the header or footer, so the next Tab threw the visitor back there.
    if (!location.hash) document.getElementById("innehall")?.focus({ preventScroll: true })
  }, [pathname])

  // One trial button at a time: this one hides while the page shows its own.
  useEffect(() => {
    const visible = new Set<Element>()
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) visible.add(target)
        else visible.delete(target)
      }
      setOtherTrial(visible.size > 0)
    })
    const buttons = document.querySelectorAll("main .btn-red")
    buttons.forEach((button) => observer.observe(button))
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (buttons.length === 0) setOtherTrial(false)
    return () => observer.disconnect()
  }, [pathname])

  const linkProps = (href: string) => ({
    href,
    "aria-current": pathname === href ? ("page" as const) : undefined,
  })

  return (
    <header className="header">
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
