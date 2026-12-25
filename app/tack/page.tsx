import Link from "next/link"
import { PageHead } from "@/components/PageHead"
import { sentPage } from "@/config/content"

export const metadata = { title: sentPage.title.replace("!", ""), robots: { index: false } }

/** After the contact form, when it was sent without JavaScript. The newsletter has its own page in lovaktiviteter/. */
export default function SentPage() {
  return (
    <PageHead title={sentPage.title} text={sentPage.text}>
      <p>{sentPage.contact}</p>
      <p>{sentPage.trial}</p>
      <p><Link href="/" className="link">{sentPage.link}</Link></p>
    </PageHead>
  )
}
