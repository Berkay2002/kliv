import Link from "next/link"
import { footer, navigation, organizationInfo } from "@/config/content"
import { Logo } from "./Logo"

export function Footer() {
  const { name, organizationNumber, address, contact, socialMedia } = organizationInfo
  return (
    <footer className="footer" data-step="">
      <Logo className="footer-logo" />
      <nav id="sidor" className="footer-pages" aria-label="Sidor">
        <ul>
          {navigation.map((item) => <li key={item.href}><Link href={item.href}>{item.name}</Link></li>)}
        </ul>
      </nav>
      <div className="footer-facts">
        <address>
          <p className="footer-name">{name}</p>
          <p>
            {address.hall}
            <br />
            {address.street}
            <br />
            {address.postalCode} {address.city}
          </p>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
          <p className="footer-org">Org.nr {organizationNumber}</p>
        </address>
        <ul>
          <li><a href={socialMedia.instagram}>Instagram</a></li>
          <li><a href={socialMedia.facebook}>Facebook</a></li>
          {footer.links.map((item) => <li key={item.href}><Link href={item.href}>{item.name}</Link></li>)}
        </ul>
      </div>
    </footer>
  )
}
