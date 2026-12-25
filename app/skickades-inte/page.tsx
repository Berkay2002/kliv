import Link from "next/link"
import type { ReactNode } from "react"
import { Logo } from "@/components/Logo"
import { PageHead } from "@/components/PageHead"
import { notSentPage, organizationInfo, trial } from "@/config/content"
import "../answer.css"

export const metadata = { title: notSentPage.title, robots: { index: false } }

const { title, text, causes, back, failed, email, unknown, tooMany, links } = notSentPage

/** One bar of the club's mark has stopped half-way, like the form. */
const HalfWay = ({ children, isUnknown }: { children: ReactNode; isUnknown?: boolean }) => (
  <div className="answer" data-unknown={isUnknown || undefined}>
    {children}
    <Logo className="answer-mark answer-mark-stopped" />
  </div>
)

/** After a form that was sent without JavaScript. The contact forms and the newsletter share it. See lib/forms.ts for the address. */
export default async function NotSentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { svar, fel, amne } = await searchParams
  const address = organizationInfo.contact.email
  const emailLink = <a href={`mailto:${address}`} className="link">{address}</a>
  const special = svar === "504" ? unknown : svar === "429" ? tooMany : undefined
  if (special) return <HalfWay isUnknown={special === unknown}><PageHead title={special.title} text={special.text}><p>{emailLink}</p></PageHead></HalfWay>

  const [href, label] = amne === "prova-judo" ? [trial.href, links.trial] : amne === undefined ? ["/lovaktiviteter", links.signup] : ["/kontakta-oss", links.contact]
  const wrong = Object.entries(causes).filter(([name]) => String(fel).split(" ").includes(name))
  return (
    <HalfWay>
      <PageHead title={title} text={wrong.length > 0 ? text : failed}>
        {wrong.length > 0 && (
          <>
            <ul className="page-head-list">{wrong.map(([name, cause]) => <li key={name}>{cause}</li>)}</ul>
            <p>{back}</p>
          </>
        )}
        <p><Link href={href} className="link">{label}</Link></p>
        <p>{email}<br />{emailLink}</p>
      </PageHead>
    </HalfWay>
  )
}
