import Link from "next/link"
import { PageHead } from "@/components/PageHead"
import { activityPage, holidayPage } from "@/config/content"
import { daysAndHours, getActivities } from "@/lib/activities"
import { factLine } from "@/lib/activity-facts"
import "./activity.css"

export default async function ActivityNotFound() {
  const [next] = (await getActivities()) ?? []
  const { title, text, next: nextText } = activityPage.notFound
  if (!next) return <PageHead title={title} text={text}><p><Link href="/lovaktiviteter" className="link">{activityPage.all}</Link></p></PageHead>

  const [days, hours] = daysAndHours(next)
  return (
    <PageHead title={title} text={text}>
      <section className="activity-next">
        <h2><span className="type-medium">{nextText}</span> <span className="type-large">{next.title}</span></h2>
        <p className="activity-when">{days} {hours && <span>{hours}</span>}</p>
        {factLine(next) && <p><strong>{factLine(next)}</strong></p>}
        {next.location && <p>{next.location}</p>}
        <Link href={`/aktivitet/${encodeURIComponent(next.id)}`} className="btn btn-black"><span>{holidayPage.upcoming.more}</span></Link>
        <p><Link href="/lovaktiviteter" className="link">{activityPage.all}</Link></p>
      </section>
    </PageHead>
  )
}
