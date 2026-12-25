import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"
import { activityPage, contactPage } from "@/config/content"
import type { Activity } from "@/lib/activities"
import { dayOf, daysAndHours, lastMoment } from "@/lib/activity-dates"
import { factLine, isOwnHall } from "@/lib/activity-facts"
import { siteUrl } from "@/lib/site"
import { shortDate } from "@/lib/week"
import { Share } from "./Share"
import "./activity.css"

interface ArticleProps {
  activity: Omit<Activity, "id">
}

/** The day, or the first and the last day, on the red bar. */
function DateBar({ activity }: ArticleProps) {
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
function CalendarLink({ link, linkText }: ArticleProps["activity"]) {
  const host = URL.canParse(link) ? new URL(link).host.replace(/^www\./, "") : ""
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

interface ActivityArticleProps extends ArticleProps {
  /** The activity's own page, without a trailing slash. */
  path: string
  /** Data for search engines. */
  children?: ReactNode
}

/** All that a visitor sees of an activity. The administrator's preview shows the same. */
export function ActivityArticle({ activity, path, children }: ActivityArticleProps) {
  const { title, location, text, image, link } = activity
  const [days, hours] = daysAndHours(activity)
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`

  return (
    <article className="activity" data-photo={image ? "" : undefined}>
      {children}

      <DateBar activity={activity} />
      <header className="activity-head">
        <h1 className="type-large">{title}</h1>
        <p className="activity-when">{days} {hours && <span>{hours}</span>}</p>
        {factLine(activity) && <p><strong>{factLine(activity)}</strong></p>}
        {location && (
          <address>
            {/* No line ends inside "Tomtbergavägen 370A," when it fits on one. */}
            <p>{location.split(/(\p{L}+ \d{1,3}(?: ?[A-Z])?\b,?)/u).map((part, i) => i % 2 ? <span key={i}>{part}</span> : part)}</p>
            {isOwnHall(location) && <p>{contactPage.visit.walk}</p>}
            <a href={map} className="link">{activityPage.map}</a>
          </address>
        )}
      </header>

      <div className="activity-actions">
        {link && <CalendarLink {...activity} />}
        <a href={`${path}/kalender.ics`} className={link ? "link" : "btn btn-black"}><span>{activityPage.calendar}</span></a>
        <Share title={title} />
      </div>
      {text && <p className="activity-description">{text}</p>}
      {/* The form looks the activity up and shows its name. In the preview there is no address yet. */}
      <p className="activity-ask">{activityPage.ask.text} <Link href={`/kontakta-oss?aktivitet=${path.split("/").pop()}`} className="link">{activityPage.ask.link}</Link></p>
      {image && (
        <div className="activity-photo">
          <Image src={image} alt="" width={1200} height={800} loading="eager" sizes="(max-width: 1023px) 100vw, 42vw" />
        </div>
      )}
      <p className="activity-all"><Link href="/lovaktiviteter" className="link">{activityPage.all}</Link></p>
    </article>
  )
}
