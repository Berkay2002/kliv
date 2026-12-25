import Link from "next/link"
import { PageHead } from "@/components/PageHead"
import { signupForm } from "@/config/content"

const { title, text, link } = signupForm.thanks

export const metadata = { title: title.replace("!", ""), robots: { index: false } }

/** After the form for mails about holiday activities, when it was sent without JavaScript. */
export default function SignedUpPage() {
  return (
    <PageHead title={title} text={text}>
      <p><Link href="/lovaktiviteter" className="link">{link}</Link></p>
    </PageHead>
  )
}
