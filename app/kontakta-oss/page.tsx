import { Field } from "@/components/Field"
import { Form } from "@/components/Form"
import { PageHead } from "@/components/PageHead"
import { contactForm, contactPage } from "@/config/content"
import { pageMetadata } from "@/lib/metadata"

export const metadata = pageMetadata({ ...contactPage.search, path: "/kontakta-oss" })

const { fields, button } = contactForm

// shortcut: the top and the working form, until the page itself is built. It doesn't read ?amne= yet.
export default function ContactPage() {
  return (
    <>
      <PageHead title={contactPage.title} text={contactPage.text} />
      <div style={{ padding: "0 var(--edge) 6rem" }}>
        <Form action="/api/contact" button={button}>
          <Field name="subject" label={fields.subject.label} as="select" required defaultValue="">
            <option value="" disabled>Välj</option>
            {fields.subject.options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </Field>
          <Field name="name" label={fields.name.label} required autoComplete="name" />
          <Field name="email" label={fields.email.label} type="email" required autoComplete="email" />
          <Field name="phone" label={fields.phone.label} type="tel" autoComplete="tel" />
          <Field name="message" label={fields.message.label} as="textarea" required />
        </Form>
      </div>
    </>
  )
}
