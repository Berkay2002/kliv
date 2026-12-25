import Link from "next/link"
import { Logo } from "@/components/Logo"
import { navigation, notFoundPage } from "@/config/content"
import "./not-found.css"

export const metadata = { title: notFoundPage.title }

/** The club's mark with one bar missing, like the page. */
export default function NotFound() {
  return (
    <div className="missing">
      <Logo className="missing-logo" />
      <div className="missing-text">
        <h1 className="type-title">{notFoundPage.title}</h1>
        <p>{notFoundPage.text}</p>
        <ul>
          {navigation.map(({ href, name }) => <li key={href}><Link href={href} className="link">{name}</Link></li>)}
        </ul>
      </div>
    </div>
  )
}
