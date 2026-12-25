import Link from "next/link"
import { PageHead } from "@/components/PageHead"

export const metadata = { title: "Sidan finns inte" }

export default function NotFound() {
  return (
    <PageHead title="Sidan finns inte" text="Den kan ha flyttats eller tagits bort.">
      <p><Link href="/" className="link">Till startsidan</Link></p>
    </PageHead>
  )
}
