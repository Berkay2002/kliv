import Link from "next/link"
import { PageHead } from "@/components/PageHead"
import { judoPage, trial } from "@/config/content"
import { pageMetadata } from "@/lib/metadata"

export const metadata = pageMetadata({ ...judoPage.search, path: "/judo" })

// shortcut: only the top of the page, until the page itself is built.
export default function JudoPage() {
  return (
    <PageHead title={judoPage.title} text={judoPage.text} photo={judoPage.photo}>
      <Link href={trial.href} className="btn btn-red"><span>{trial.label}</span></Link>
    </PageHead>
  )
}
