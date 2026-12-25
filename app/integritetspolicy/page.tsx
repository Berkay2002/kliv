import Link from "next/link"
import { JsonLd } from "@/components/JsonLd"
import { TextPage } from "@/components/TextPage"
import { privacyPolicy } from "@/config/legal"
import { drawnImage, pageMetadata } from "@/lib/metadata"
import { breadcrumbData } from "@/lib/structured-data"

export const metadata = pageMetadata({ title: privacyPolicy.title, description: privacyPolicy.summary, path: "/integritetspolicy", image: drawnImage("/dela/uppgifter.png", privacyPolicy.title) })

export default function PrivacyPage() {
  return (
    <TextPage page={privacyPolicy}>
      <JsonLd data={breadcrumbData([privacyPolicy.title, "/integritetspolicy"])} />
      <p><Link href="/kontakta-oss">Kontakta oss</Link></p>
    </TextPage>
  )
}
