import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/JsonLd"
import { activityPage, holidayPage } from "@/config/content"
import { dayOf, daysAndHours, getActivities, lastMoment, type Activity } from "@/lib/activities"
import { ageOf, needsNoSignup } from "@/lib/activity-facts"
import { pageMetadata } from "@/lib/metadata"
import { siteUrl } from "@/lib/site"
import { activityData, breadcrumbData } from "@/lib/structured-data"
import { shortDate } from "@/lib/week"
import { canBeId, findActivity, type Props } from "./find"
import ActivityNotFound from "./not-found"
import { Share } from "./Share"
import "./activity.css"

// The calendar can change at any time.
export const revalidate = 300

/** Makes the pages static, so that the last good one stays when the calendar is down. New activities get theirs on the first visit. */
export const generateStaticParams = async () => ((await getActivities()) ?? []).map(({ id }) => ({ id }))

const pathOf = ({ id }: Activity) => `/aktivitet/${encodeURIComponent(id)}`

export async function generateMetadata(props: Props): Promise<Metadata> {
  const activity = await findActivity(props)
  if (!activity) return { title: activityPage.notFound.title, robots: { index: false } }
  const { title, location, text, image } = activity
  const facts = [daysAndHours(activity).join(" "), ageOf(activity) || activityPage.who, location, activityPage.free, text.replace(/\s+/g, " ")].filter(Boolean).join(". ")
  const description = facts[0].toUpperCase() + facts.slice(1)
  return pageMetadata({
    title,
    description: description.length > 160 ? `${description.slice(0, 157).replace(/\s\S*$/, "")} …` : description,
    path: pathOf(activity),
    // Through our own image service, because an uploaded picture can be too heavy for the apps that show links.
    image: image ? { url: `/_next/image?url=${encodeURIComponent(image)}&w=1200&q=75`, alt: title } : undefined,
  })
}

/** The day, or the first and the last day, on the red bar. */
function DateBar({ activity }: { activity: Activity }) {
  const last = lastMoment(activity)
  const days = dayOf(activity.start) === dayOf(last) ? [activity.start] : [activity.start, last]
  return (
    <div className="activity-date" aria-hidden="true">
      {days.map((value, i) => {
        const [weekday, day, month] = shortDate(value)
        return (
          <p key={value}>
            {i > 0 && <span className="activity-to">{activityPage.to}</span>}
            {weekday}<b>{day}</b>{month}
          </p>
        )
      })}
    </div>
  )
}

/** The button from the calendar. Says where it goes when that is another website. */
function CalendarLink({ link, linkText }: Activity) {
  const host = /^https?:/.test(link) ? new URL(link).host.replace(/^www\./, "") : ""
  const isOther = host && host !== new URL(siteUrl).host.replace(/^www\./, "")
  return (
    <div className="activity-link">
      <a href={link} className="btn btn-black" rel={isOther ? "noopener" : undefined}>
        <span>{linkText || activityPage.link}</span>
        {isOther && <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M5 3h8v8" /></svg>}
      </a>
      {isOther && <p className="type-small">{activityPage.linkGoesTo} {host}</p>}
    </div>
  )
}

export default async function ActivityPage(props: Props) {
  const activity = await findActivity(props)
  if (!canBeId((await props.params).id)) notFound()
  // Old mails and shared links end here. notFound() would send an empty page that only JavaScript can fill.
  if (!activity) return <ActivityNotFound />

  const { title, location, text, image, link } = activity
  const [days, hours] = daysAndHours(activity)
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`

  return (
    <article className="activity" data-photo={image ? "" : undefined}>
      {/* Google requires a place. */}
      {location && <JsonLd data={activityData(activity)} />}
      <JsonLd data={breadcrumbData([holidayPage.title, "/lovaktiviteter"], [title, pathOf(activity)])} />

      <DateBar activity={activity} />
      <header className="activity-head">
        <h1 className="type-large">{title}</h1>
        <p className="activity-when">{days} <span>{hours}</span></p>
        <p><strong>{ageOf(activity) || activityPage.who}</strong></p>
        {location && (
          <address>
            <p>{location}</p>
            <a href={map} className="link">{activityPage.map}</a>
          </address>
        )}
        <p><strong>{activityPage.free}.</strong> {needsNoSignup(activity) && activityPage.noSignup}</p>
      </header>

      <div className="activity-actions">
        {link && <CalendarLink {...activity} />}
        <a href={`${pathOf(activity)}/kalender.ics`} className={link ? "link" : "btn btn-black"}><span>{activityPage.calendar}</span></a>
        <Share title={title} />
      </div>
      {text && <p className="activity-description">{text}</p>}
      {image && (
        <div className="activity-photo">
          <Image src={image} alt="" width={1200} height={800} loading="eager" sizes="(max-width: 1023px) 100vw, 42vw" />
        </div>
      )}
      <p className="activity-all"><Link href="/lovaktiviteter" className="link">{activityPage.all}</Link></p>
    </article>
  )
}
