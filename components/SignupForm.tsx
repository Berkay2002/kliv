import { signupForm } from "@/config/content"
import { Field } from "./Field"
import { Form, SentAddress } from "./Form"

/** Leaves an e-mail address for news about holiday activities. `title` when the page needs other words, or none: "". */
export function SignupForm({ title = signupForm.title }: { title?: string }) {
  return (
    <Form
      action="/api/subscribers"
      button={signupForm.button}
      className="signup"
      done={<p className="type-medium signup-done">{signupForm.done[0]} <SentAddress /> {signupForm.done[1]}</p>}
    >
      {title && <h3 className="type-medium">{title}</h3>}
      <Field name="email" label={signupForm.label} type="email" required autoComplete="email" enterKeyHint="send" />
    </Form>
  )
}
