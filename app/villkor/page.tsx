import Link from "next/link"
import { JsonLd } from "@/components/JsonLd"
import { TextPage } from "@/components/TextPage"
import { terms } from "@/config/legal"
import { drawnImage, pageMetadata } from "@/lib/metadata"
import { breadcrumbData } from "@/lib/structured-data"

export const metadata = pageMetadata({ title: terms.title, description: terms.summary, path: "/villkor", image: drawnImage("/dela/villkor.png", terms.title) })

export default function TermsPage() {
  return (
    <TextPage page={terms}>
      <JsonLd data={breadcrumbData([terms.title, "/villkor"])} />
      <p><Link href="/kontakta-oss">Kontakta oss</Link></p>
    </TextPage>
  )
}
