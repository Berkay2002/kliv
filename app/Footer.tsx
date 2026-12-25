import Link from "next/link"
import { footer, organizationInfo } from "@/config/content"
import { Logo } from "@/components/klivet/Logo"

export default function Footer() {
  const { address, contact, socialMedia } = organizationInfo
  return (
    <footer className="fot" data-kliv="">
      <Logo className="fot-logo" />
      <div className="fot-text">
        <p className="fot-namn">{organizationInfo.name}</p>
        <address>
          <p>
            Kärsbyhallen
            <br />
            {address.street}
            <br />
            {address.postalCode} {address.city}
          </p>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
        </address>
        <ul>
          <li><a href={socialMedia.instagram}>Instagram</a></li>
          <li><a href={socialMedia.facebook}>Facebook</a></li>
          <li><Link href={footer.links.privacy.href}>{footer.links.privacy.label}</Link></li>
          <li><Link href={footer.links.terms.href}>{footer.links.terms.label}</Link></li>
        </ul>
        <p className="fot-org">Org.nr {organizationInfo.organizationNumber}</p>
      </div>
    </footer>
  )
}
