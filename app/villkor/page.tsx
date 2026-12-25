import Link from "next/link"
import { TextPage } from "@/components/TextPage"
import { terms } from "@/config/legal"
import { pageMetadata } from "@/lib/metadata"

export const metadata = pageMetadata({ title: terms.title, description: terms.summary, path: "/villkor" })

export default function TermsPage() {
  return (
    <TextPage page={terms}>
      <p><Link href="/kontakta-oss">Kontakta oss</Link></p>
    </TextPage>
  )
}
