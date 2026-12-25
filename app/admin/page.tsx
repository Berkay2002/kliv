import { PageHead } from "@/components/PageHead"
import { isAuthorizedAdmin } from "@/lib/admin-auth"
import { Admin } from "./Admin"

export default async function AdminPage() {
  if (await isAuthorizedAdmin()) return <><Admin /><noscript><p className="admin-work">Den här sidan behöver JavaScript.</p></noscript></>
  return <PageHead title="Fel konto" text="Det här kontot får inte ändra aktiviteter. Logga ut och logga in med administratörens konto." />
}
