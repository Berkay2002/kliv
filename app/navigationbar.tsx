"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"
import { homePage, navigation } from "@/config/content"
import { Logo } from "@/components/klivet/Logo"

const links = navigation.filter((item) => item.href !== "/")
const trial = homePage.hero.primary

export default function Navigation() {
  const pathname = usePathname()
  const menu = useRef<HTMLDialogElement>(null)

  // Close when the visitor has gone to another page, not before, so the page never flashes behind.
  useEffect(() => menu.current?.close(), [pathname])

  const linkProps = (href: string) => ({
    href,
    "aria-current": pathname.startsWith(href) ? ("page" as const) : undefined,
  })

  return (
    <header className="huvud">
      <Link href="/" className="huvud-logo" aria-label="Kliv IF, till startsidan">
        <Logo />
      </Link>
      <nav className="huvud-nav" aria-label="Huvudmeny">
        {links.map((item) => (
          <Link key={item.href} {...linkProps(item.href)}>
            {item.name}
          </Link>
        ))}
      </nav>
      <Link href={trial.href} className="knapp knapp-rod huvud-prova">
        <span>Prova gratis</span>
      </Link>
      <button type="button" className="huvud-meny" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
        Meny
      </button>

      <dialog ref={menu} className="meny" aria-label="Meny">
        <div className="meny-stolpar" aria-hidden="true">
          <i /><i /><i /><i />
        </div>
        <div className="meny-topp">
          <Logo className="meny-logo" />
          <button type="button" className="huvud-meny" onClick={() => menu.current?.close()}>
            Stäng
          </button>
        </div>
        <nav className="meny-lankar" aria-label="Meny">
          {links.map((item) => (
            <Link key={item.href} {...linkProps(item.href)} onClick={() => pathname === item.href && menu.current?.close()}>
              {item.name}
            </Link>
          ))}
        </nav>
        <Link href={trial.href} className="knapp knapp-rod meny-prova">
          <span>{trial.label}</span>
        </Link>
      </dialog>
    </header>
  )
}
