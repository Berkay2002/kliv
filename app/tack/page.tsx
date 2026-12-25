import Link from "next/link"
import { PageHead } from "@/components/PageHead"
import { contactPage, sentPage } from "@/config/content"

export const metadata = { title: sentPage.title.replace("!", ""), robots: { index: false } }

/** After a form that was sent without JavaScript. The contact forms and the newsletter share it. See lib/forms.ts for the address. */
export default async function SentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { amne } = await searchParams
  return (
    <PageHead title={sentPage.title} text={sentPage.text}>
      {amne === "prova-judo" && <p><strong>{contactPage.trial.wait}</strong></p>}
      <p>{amne === undefined ? sentPage.signup : sentPage.contact}</p>
      <p><Link href="/" className="link">{sentPage.link}</Link></p>
    </PageHead>
  )
}
