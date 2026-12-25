import Link from "next/link"
import { TextPage } from "@/components/TextPage"
import { privacyPolicy } from "@/config/legal"
import { pageMetadata } from "@/lib/metadata"

export const metadata = pageMetadata({ title: privacyPolicy.title, description: privacyPolicy.summary, path: "/integritetspolicy" })

export default function PrivacyPage() {
  return (
    <TextPage page={privacyPolicy}>
      <p><Link href="/kontakta-oss">Kontakta oss</Link></p>
    </TextPage>
  )
}
