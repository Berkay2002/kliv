import { PageHead } from "@/components/PageHead"
import { notSentPage, organizationInfo } from "@/config/content"

export const metadata = { title: notSentPage.title, robots: { index: false } }

/** After a form that was sent without JavaScript. The contact form and the newsletter share it. */
export default function NotSentPage() {
  const { email } = organizationInfo.contact
  return (
    <PageHead title={notSentPage.title} text={notSentPage.text}>
      <p>{notSentPage.email}<br /><a href={`mailto:${email}`} className="link">{email}</a></p>
    </PageHead>
  )
}
