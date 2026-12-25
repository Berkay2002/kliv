import { Form } from "@/components/Form"
import { PageHead } from "@/components/PageHead"
import { notSentPage, organizationInfo, unsubscribePage } from "@/config/content"

// The address holds the reader's own token, so it is never passed on to another site.
export const metadata = { title: unsubscribePage.title, robots: { index: false }, referrer: "no-referrer" as const }

const { title, text, button, done, noToken, oldLink, error } = unsubscribePage
/** What the API route answered, when the form was sent without JavaScript. */
const answers: Record<string, typeof done> = { 200: done, 400: noToken, 404: oldLink, 503: error }

/** Opening the page changes nothing: mail programs open links by themselves. Only the button ends the mails. */
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token, svar } = await searchParams
  const answer = answers[String(svar)] ?? (token ? undefined : noToken)
  const { email } = organizationInfo.contact
  const emailLink = <p><a href={`mailto:${email}`} className="link">{email}</a></p>

  if (answer) {
    return (
      <PageHead title={answer.title} text={answer.text}>
        {(answer === noToken || answer === error) && <p>{notSentPage.email}</p>}
        {answer !== done && emailLink}
      </PageHead>
    )
  }
  return (
    <PageHead title={title} text={text}>
      <Form
        action="/api/subscribers/unsubscribe"
        button={button}
        done={<p className="type-medium">{done.title}. {done.text}</p>}
        gone={<><h2 className="type-medium">{oldLink.title}</h2><p>{oldLink.text}</p>{emailLink}</>}
      >
        <input type="hidden" name="token" value={String(token)} />
      </Form>
    </PageHead>
  )
}
