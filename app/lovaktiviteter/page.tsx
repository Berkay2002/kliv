import Image from "next/image"
import Link from "next/link"
import { JsonLd } from "@/components/JsonLd"
import { PageHead } from "@/components/PageHead"
import { SignupForm } from "@/components/SignupForm"
import { Week } from "@/components/Week"
import { holidayPage } from "@/config/content"
import { nextHoliday } from "@/config/holidays"
import { daysAndHours, formatDays, getActivities, groupSeries, holidayNews, type Activity } from "@/lib/activities"
import { costsMoney, factLine, shortPlace } from "@/lib/activity-facts"
import { pageMetadata, shareImages } from "@/lib/metadata"
import { breadcrumbData } from "@/lib/structured-data"
import { shortDate, weekOf } from "@/lib/week"
import "./holiday.css"

const { search, searchWhenPriced, title, titleWhenPriced, upcoming, stations, about } = holidayPage
const path = "/lovaktiviteter"

export async function generateMetadata() {
  const isPriced = (await getActivities())?.some(costsMoney)
  return pageMetadata(isPriced ? { ...searchWhenPriced, path, image: shareImages.holidays } : { ...search, path, image: shareImages.freeHolidays }) // Its picture says "Gratis".
}
// The calendar can change at any time.
export const revalidate = 300

const pageOf = ({ id }: Activity) => `/aktivitet/${encodeURIComponent(id)}`

function Head({ title, next, later }: { title: string; next?: Activity; later: Activity[] }) {
  if (next) {
    const [, hours] = daysAndHours(next)
    return (
      <PageHead title={title} cut={<Week {...weekOf(next)} className="holiday-week" />}>
        <section className="holiday-next">
          <h2>
            <span className="holiday-date">{formatDays(next)}</span>{" "}
            <span className="type-medium">{next.title}</span>
          </h2>
          {(hours || next.location) && (
            <p>{hours && <strong>{hours.replace(/^k/, "K")}</strong>}{hours && next.location && ", "}{shortPlace(next.location)}</p>
          )}
          {factLine(next) && <p><strong>{factLine(next)}</strong></p>}
          <Link href={pageOf(next)} className="btn btn-black"><span>{upcoming.more}</span></Link>
          {later.length > 0 && <LaterDays later={later} />}
        </section>
      </PageHead>
    )
  }
  const holiday = nextHoliday()
  const news = holidayNews()
  return (
    <PageHead title={title} cut={holiday && <Week days={weekOf(holiday).days} className="holiday-week" />}>
      <section className="holiday-next">
        <h2 className="type-large">{upcoming.emptyTitle}</h2>
        {news && <p>{news}</p>}
        <SignupForm title={upcoming.emptyText} />
      </section>
    </PageHead>
  )
}

/** An activity that comes every week would fill the page. */
const DAYS_SHOWN = 5

/** The other days of a repeated activity. Each has its own page. */
function LaterDays({ later }: { later: Activity[] }) {
  const shown = later.length > DAYS_SHOWN + 1 ? later.slice(0, DAYS_SHOWN) : later
  const left = later.length - shown.length
  return (
    <p className="holiday-later">
      {upcoming.also}{" "}
      {shown.map((activity, i) => (
        <span key={activity.id}>
          {i > 0 && (i === later.length - 1 ? " och " : ", ")}
          <Link href={pageOf(activity)}>{formatDays(activity).replace(/^\p{L}+dag /u, "")}</Link>
        </span>
      ))}
      {left > 0 && ` och ${left} ${upcoming.moreTimes}`}
    </p>
  )
}

/** The rest of the activities, as compact rows with a small date tab each. */
function Others({ groups }: { groups: Activity[][] }) {
  return (
    <section className="holiday-others">
      <h2 className="type-large">{upcoming.others}</h2>
      <ul>
        {groups.map(([activity, ...later]) => {
          const [, day, month] = shortDate(activity.start)
          const [days, hours] = daysAndHours(activity)
          const facts = factLine(activity)
          return (
            <li key={activity.id}>
              <Link href={pageOf(activity)}>
                <span className="holiday-tab" aria-hidden="true"><b>{day}</b>{month}</span>
                <h3 className="type-medium">{activity.title}</h3>
                <p>{days} {hours && <span>{hours}</span>}</p>
                {activity.location && <p>{shortPlace(activity.location)}</p>}
                {/* Most activities are free, so a price must stand out. */}
                {facts && <p>{costsMoney(activity) ? <strong>{facts}</strong> : facts}</p>}
              </Link>
              {later.length > 0 && <LaterDays later={later} />}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default async function HolidayPage() {
  const activities = await getActivities()
  const isPriced = activities?.some(costsMoney)
  const heading = isPriced ? titleWhenPriced : title
  // The other days of the next activity stand with it, not as a row of their own.
  const [[next, ...later] = [], ...others] = groupSeries(activities ?? [])

  return (
    <div className="holiday-page">
      <JsonLd data={breadcrumbData([titleWhenPriced, path])} />
      {activities ? <Head title={heading} next={next} later={later} /> : <PageHead title={heading} text={upcoming.unavailable} />}
      {others.length > 0 && <Others groups={others} />}

      {/* Giant Jenga is one of the things to try, so the photos are blocks in a tower. Each one is pushed in from its side. */}
      <section className="tower">
        <h2 className="type-large">{stations.title}</h2>
        <ul>
          {stations.photos.map(({ name, image, focus, zoom = 1, alt }) => (
            <li key={name} data-step="">
              <div className="tower-block moves">
                <Image src={image} alt={alt} fill sizes={`(max-width: 1023px) ${72 * zoom}vw, ${36 * zoom}vw`} style={{ objectPosition: focus, transformOrigin: focus, scale: zoom }} />
              </div>
              <h3>{name}</h3>
            </li>
          ))}
        </ul>
        <div className="tower-about">
          <h2 className="type-large">
            {about.titleLines.map((line) => <span key={line}>{line} </span>)}
          </h2>
          <p>{[about.why, !isPriced && about.free, about.partners].filter(Boolean).join(" ")}</p>
        </div>
      </section>

      {/* Without activities the form stands at the top of the page. */}
      {(next || !activities) && (
        <section className="holiday-signup">
          <SignupForm />
        </section>
      )}
    </div>
  )
}
