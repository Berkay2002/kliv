import Image, { getImageProps } from "next/image"
import Link from "next/link"
import { homePage, judoFacts, organizationInfo, signupForm, trial } from "@/config/content"
import { JsonLd } from "@/components/JsonLd"
import { PhotoBars } from "@/components/PhotoBars"
import { SignupForm } from "@/components/SignupForm"
import { Week } from "@/components/Week"
import { formatDays, formatTime, getActivities, holidayNews, type Activity } from "@/lib/activities"
import { costsMoney, factLine, shortPlace } from "@/lib/activity-facts"
import { pageMetadata, shareImages } from "@/lib/metadata"
import { clubData } from "@/lib/structured-data"
import "./home.css"

const { search, hero, judo, trainer, firstTime, holiday } = homePage
const { address, mapLink } = organizationInfo

export async function generateMetadata() {
  const isPriced = (await getActivities())?.some(costsMoney)
  return pageMetadata({ title: search.title, description: isPriced ? search.descriptionWhenPriced : search.description, path: "/", image: shareImages.home })
}
// The calendar can change at any time.
export const revalidate = 300

function HeroPhoto() {
  const wide = getImageProps({ src: hero.image, alt: "", fill: true, quality: 50, sizes: "(max-width: 1023px) 220vw, 160vw" }).props
  const lying = getImageProps({ src: hero.image, alt: "", fill: true, quality: 50, sizes: "158vw" }).props
  const tall = getImageProps({ src: hero.imagePortrait, alt: "", fill: true, quality: 50, sizes: "115vw" }).props
  return (
    <picture>
      <source media="(max-width: 1023px) and (max-height: 500px) and (min-aspect-ratio: 4/3)" srcSet={lying.srcSet} sizes={lying.sizes} />
      <source media="(max-width: 767px)" srcSet={tall.srcSet} sizes={tall.sizes} />
      <img src={wide.src} srcSet={wide.srcSet} sizes={wide.sizes} alt="" fetchPriority="high" decoding="sync" />
    </picture>
  )
}

const TrialButton = () => <Link href={trial.href} className="btn btn-red"><span>{trial.label}</span></Link>
const AllActivities = () => <Link href={holiday.all.href} className="link">{holiday.all.label}</Link>
/** The sign-up, folded until someone asks for it. */
const MoreNews = () => (
  <details className="holiday-news">
    <summary className="link">{signupForm.title}</summary>
    <SignupForm title="" />
  </details>
)

/** The next activity, or the next holiday and a way to hear more. Without an answer from the calendar only the link is shown. */
function NextActivity({ activities }: { activities: Activity[] | null }) {
  if (!activities) return <><AllActivities /><MoreNews /></>

  const [next] = activities
  if (!next) {
    const news = holidayNews()
    return (
      <>
        <h3 className="type-large">{holiday.emptyTitle}</h3>
        {news && <p>{news}</p>}
        <SignupForm title={holiday.signup} />
      </>
    )
  }

  const time = formatTime(next)
  return (
    <>
      <h3 className="type-medium">{holiday.nextTitle} <span className="next-date">{formatDays(next)}</span></h3>
      <Link href={`/aktivitet/${encodeURIComponent(next.id)}`} className="link type-medium next-title">{next.title}</Link>
      <p>{[time && `Kl.\u00a0${time}`, shortPlace(next.location)].filter(Boolean).join(". ")}</p>
      {factLine(next) && <p><strong>{factLine(next)}</strong></p>}
      {activities.length > 1 && <AllActivities />}
      <MoreNews />
    </>
  )
}

export default async function Home() {
  const activities = await getActivities()
  const isPriced = activities?.some(costsMoney)
  return (
    <div className="home">
      <JsonLd data={clubData} />

      <section className="hero" data-step="">
        <PhotoBars count={6} alt={hero.alt} className="hero-stage">
          <HeroPhoto />
        </PhotoBars>
        <div className="hero-text">
          <h1>
            {hero.titleLines.map((line) => <span key={line}>{line} </span>)}
          </h1>
          <p className="hero-facts">
            <strong>{hero.where}</strong>
            {hero.offers.map((offer) => <span key={offer}>{offer}</span>)}
          </p>
          <div className="hero-actions">
            <Link href={hero.primary.href} className="btn btn-black"><span>{isPriced ? hero.primary.labelWhenPriced : hero.primary.label}</span></Link>
            <Link href={trial.href} className="link">{trial.label}</Link>
          </div>
        </div>
      </section>

      <section className="holiday">
        <h2 className="type-huge">
          {(isPriced ? holiday.titleLinesWhenPriced : holiday.titleLines).map((line) => <span key={line}>{line} </span>)}
        </h2>
        <div className="holiday-photos">
          {holiday.photos.map(({ image, alt }, i) => (
            <div key={image}>
              <Image src={image} alt={alt} fill sizes={i === 1 || i === 2 ? "(max-width: 1023px) 31vw, 15vw" : "(max-width: 1023px) 70vw, 35vw"} />
            </div>
          ))}
        </div>
        <div className="holiday-text">
          <div>
            <p className="type-medium">{holiday.text}</p>
            <p>{isPriced ? holiday.noDemandsWhenPriced : holiday.noDemands}</p>
          </div>
          <div>
            <NextActivity activities={activities} />
          </div>
        </div>
      </section>

      <section className="judo-intro">
        <h2 className="type-huge">{judo.titleLines.map((line) => <span key={line}>{line} </span>)}</h2>
        <p className="type-medium">{judo.safety}</p>
      </section>

      <section className="judo" id="judo" data-step="">
        <Week days={["mån", "tis", "ons", "tor", "fre", "lör", "sön"]} active={judoFacts.weekday}>
          <div className="judo-facts">
            {/* The time may break at its dash here, or wider letters would break it inside a number. */}
            <h2>{judoFacts.days} <span>{judoFacts.time.replaceAll("\u2060", "")}</span></h2>
            <address>
              <p className="type-medium">{address.hall}</p>
              <p><span className="street">{address.street},</span> {address.city}</p>
              <p>{judo.walk}</p>
              <a href={mapLink} className="link">{judo.map}</a>
            </address>
            <dl>
              {judo.prices.map((price) => (
                <div key={price.amount}>
                  <dt>{price.amount}</dt>
                  <dd>{price.text}</dd>
                </div>
              ))}
            </dl>
            <p className="type-medium">{judo.freedom}</p>
          </div>
        </Week>
      </section>

      <section className="first">
        <Image src={firstTime.image} alt={firstTime.alt} width={1309} height={834} sizes="100vw" />
        <div>
          <h2 className="type-title">{firstTime.title}</h2>
          <ol>
            {firstTime.steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <TrialButton />
        </div>
      </section>

      <section className="trainer">
        <Image src={trainer.image} alt={trainer.alt} width={828} height={890} sizes="(max-width: 767px) 100vw, (max-width: 1023px) 44vw, 60vw" />
        <div>
          <h2 className="type-title">{trainer.title}</h2>
          {trainer.text.map((text) => <p key={text}>{text}</p>)}
        </div>
      </section>
    </div>
  )
}
