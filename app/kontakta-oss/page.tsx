import Link from "next/link"
import type { ReactNode } from "react"
import { Field } from "@/components/Field"
import { Form, SentAddress } from "@/components/Form"
import { JsonLd } from "@/components/JsonLd"
import { PageHead } from "@/components/PageHead"
import { TrainingWeek } from "@/components/TrainingWeek"
import { board, contactForm, contactPage, footer, organizationInfo, trial } from "@/config/content"
import { formatDays, getActivities } from "@/lib/activities"
import { drawnImage, pageMetadata } from "@/lib/metadata"
import { breadcrumbData } from "@/lib/structured-data"
import "./contact.css"

const { fields, button } = contactForm
const { address, contact, mapLink, socialMedia } = organizationInfo
const TRIAL = "prova-judo"
/** Longer than the 20 seconds that the server gives the mail, so that the visitor hears what the server knows. */
const TIMEOUT = 25_000

/** Read on the server, so the right form is there from the first byte, also without JavaScript. */
type Props = { searchParams: Promise<{ amne?: string | string[]; aktivitet?: string | string[] }> }
const isTrial = async ({ searchParams }: Props) => (await searchParams).amne === TRIAL

/** `Simning, onsdag 7 april`, from the calendar and never from the address, where anyone can write anything. */
async function activityIn({ searchParams }: Props) {
  const { aktivitet } = await searchParams
  if (!aktivitet) return
  // The form must work also when the calendar doesn't.
  const activity = (await getActivities().catch(() => null))?.find(({ id }) => id === aktivitet)
  return activity && `${activity.title}, ${formatDays(activity)}`
}

export async function generateMetadata(props: Props) {
  return (await isTrial(props))
    ? pageMetadata({ ...contactPage.trial.search, path: trial.href, image: drawnImage("/dela/prova.png", contactPage.trial.title) })
    : pageMetadata({ ...contactPage.search, path: "/kontakta-oss", image: drawnImage("/dela/kontakt.png", contactPage.title) })
}

const NameAndEmail = () => (
  <>
    <Field name="name" label={fields.name.label} required autoComplete="name" />
    <Field name="email" label={fields.email.label} type="email" required autoComplete="email" />
  </>
)

/** What every thank-you says. `children` is what matters most and comes first. */
function Thanks({ children }: { children?: ReactNode }) {
  const { title, to, wrongAddress } = contactPage.thanks
  return (
    <>
      <h2 className="type-large">{title}</h2>
      {children}
      <p>{to} <SentAddress />.</p>
      <p>{wrongAddress} <a href={`mailto:${contact.email}`}>{contact.email}</a>.</p>
    </>
  )
}

function TrialForm() {
  const { button, wait, thanks } = contactPage.trial
  return (
    <Form
      key={TRIAL}
      action="/api/contact"
      timeout={TIMEOUT}
      keep="trial"
      button={button}
      buttonColor="red"
      className="contact-trial"
      done={
        <>
          <Thanks>
            <p className="type-medium">{wait}</p>
          </Thanks>
          <p>{thanks.moreChildren}</p>
          <TrainingWeek />
        </>
      }
    >
      <input type="hidden" name="subject" value={TRIAL} />
      <NameAndEmail />
      <Field name="age" label={fields.age.label} hint={fields.age.hint} required inputMode="numeric" maxLength={2} />
      {/* Few parents need it, and closed it lifts the button. The length is the limit of the route: a message about it would be hidden in here. */}
      <details>
        <summary>{fields.message.trialOpen}</summary>
        <Field name="message" label={fields.message.label} hint={fields.message.trialHint} as="textarea" maxLength={5000} />
      </details>
    </Form>
  )
}

/** `activity`: what it is about, when the visitor comes from an activity's page. Then there is nothing to choose. */
function OtherForm({ activity }: { activity?: string }) {
  return (
    <Form key="other" action="/api/contact" timeout={TIMEOUT} keep="contact" button={button} done={<Thanks />}>
      {activity ? (
        <>
          <p className="contact-about">{contactPage.aboutActivity} <strong>{activity.replace(/(\d)–(\d)/, "$1\u2060–\u2060$2")}</strong></p>
          <input type="hidden" name="subject" value="activities" />
          <input type="hidden" name="activity" value={activity} />
        </>
      ) : (
        <Field name="subject" label={fields.subject.label} as="select" required defaultValue="">
          <option value="" disabled>Välj</option>
          {fields.subject.options.filter(({ value }) => value !== TRIAL).map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </Field>
      )}
      <NameAndEmail />
      <Field name="phone" label={fields.phone.label} type="tel" autoComplete="tel" />
      <Field name="message" label={fields.message.label} as="textarea" required />
    </Form>
  )
}

export default async function ContactPage(props: Props) {
  const [wantsTrial, activity] = await Promise.all([isTrial(props), activityIn(props)])
  const { trial: trialText, toTrial, email, social, visit, board: boardText } = contactPage
  const { title } = wantsTrial ? trialText : contactPage

  return (
    <>
      <JsonLd data={breadcrumbData([contactPage.title, "/kontakta-oss"], ...(wantsTrial ? [[title, trial.href] as [string, string]] : []))} />
      <div className="contact">
        <PageHead title={title} text={wantsTrial ? undefined : contactPage.text}>
          {wantsTrial ? (
            <p className="contact-facts">
              <strong>{trialText.when}</strong>
              <span>{trialText.where}</span>
              <span>{trialText.after}</span>
            </p>
          ) : (
            <p>
              {toTrial.text}
              <br />
              <Link href={trial.href} className="link">{toTrial.link}</Link>
            </p>
          )}
        </PageHead>
        <div className="contact-form">
          {wantsTrial ? <TrialForm /> : <OtherForm activity={activity} />}
          <div className="contact-privacy">
            {wantsTrial && <><p className="type-medium">{trialText.wait}</p><p>{trialText.answer}</p></>}
            <Link href={footer.links[0].href}>{footer.links[0].name}</Link>
          </div>
        </div>
        <div className="contact-ways">
          <section>
            <h2 className="type-medium">{email.title}</h2>
            <a href={`mailto:${contact.email}`} className="link">{contact.email}</a>
            <h2 className="type-medium">{social.title}</h2>
            <ul>
              {socialMedia.map(({ name, href }) => <li key={href}><a href={href} className="link">{name}</a></li>)}
            </ul>
          </section>
          <section>
            <h2 className="type-medium">{visit.title}</h2>
            <address>
              {address.hall}
              <br />
              {address.street}
              <br />
              {address.postalCode} {address.city}
            </address>
            <p>{visit.walk}</p>
            <a href={mapLink} className="link">{visit.map}</a>
          </section>
        </div>
      </div>

      <section className="contact-board">
        <h2 className="type-large">{boardText.title}</h2>
        <ul>
          {board.map((person) => (
            <li key={person.name}>
              <strong>{person.name}</strong>
              <span>{person.role}</span>
              {person.email && <a href={`mailto:${person.email}`}>{person.email}</a>}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
