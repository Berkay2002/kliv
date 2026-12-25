import Link from "next/link"
import { Logo } from "@/components/Logo"
import { PageHead } from "@/components/PageHead"
import { TrainingWeek } from "@/components/TrainingWeek"
import { contactPage, sentPage } from "@/config/content"
import "../answer.css"

export const metadata = { title: sentPage.title.replace("!", ""), robots: { index: false } }

/** After a form that was sent without JavaScript. The contact forms and the newsletter share it. See lib/forms.ts for the address. */
export default async function SentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { amne } = await searchParams
  const isTrial = amne === "prova-judo"
  return (
    <div className="answer">
      <PageHead title={sentPage.title} text={sentPage.text}>
        {isTrial && <p><strong>{contactPage.trial.wait}</strong></p>}
        <p>{amne === undefined ? sentPage.signup : sentPage.contact}</p>
        {isTrial && <p>{contactPage.trial.thanks.moreChildren}</p>}
        <p><Link href="/" className="link">{sentPage.link}</Link></p>
      </PageHead>
      {isTrial ? <TrainingWeek /> : <Logo className="answer-mark" />}
    </div>
  )
}
