import { auth } from "@clerk/nextjs/server"
import { PageHead } from "@/components/PageHead"
import { isAuthorizedAdmin } from "@/lib/admin-auth"
import { Admin } from "./Admin"

export default async function AdminPage() {
  await auth.protect() // Sends a visitor who isn't signed in to Clerk's sign-in page, and back here afterwards.
  if (await isAuthorizedAdmin()) return <><Admin /><noscript><p className="admin-work">Den här sidan behöver JavaScript.</p></noscript></>
  return <PageHead title="Fel konto" text="Det här kontot får inte ändra aktiviteter. Logga ut och logga in med administratörens konto." />
}
