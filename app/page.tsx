import Image, { getImageProps } from "next/image"
import Link from "next/link"
import type { CSSProperties } from "react"
import { homePage, judoFacts, organizationInfo, trial } from "@/config/content"
import { JsonLd } from "@/components/JsonLd"
import { PhotoBars, Window } from "@/components/PhotoBars"
import { SignupForm } from "@/components/SignupForm"
import { Week } from "@/components/Week"
import { pageMetadata } from "@/lib/metadata"
import { clubData } from "@/lib/structured-data"
import "./home.css"

const { search, hero, safety, judo, trainer, firstTime, holiday } = homePage
const { address, mapLink } = organizationInfo

export const metadata = pageMetadata({ ...search, path: "/" })

const i = (index: number) => ({ "--i": index }) as CSSProperties

/** SAMPLE DATA for the design only. The real activity comes from Google Calendar. */
const SAMPLE_ACTIVITY = {
  title: "Idrottsdag",
  weekday: 2,
  date: "onsdag 3 mars",
  time: "10.00–15.00",
  place: "Kärsbyhallen, Norsborg",
}
const SAMPLE_HOLIDAY = "Nästa lov är sportlovet, 1–5 mars."

function HeroPhoto() {
  const wide = getImageProps({ src: hero.image, alt: "", fill: true, sizes: "max(100vw, 134svh)", quality: 75 }).props
  const tall = getImageProps({ src: hero.imagePortrait, alt: "", fill: true, sizes: "100vw", quality: 75 }).props
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={tall.srcSet} sizes={tall.sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={wide.src} srcSet={wide.srcSet} sizes={wide.sizes} alt="" fetchPriority="high" decoding="async" />
    </picture>
  )
}

export default async function Home({ searchParams }: { searchParams: Promise<{ tomt?: string }> }) {
  const activity = (await searchParams).tomt === "1" ? null : SAMPLE_ACTIVITY

  return (
    <>
      <JsonLd data={clubData} />

      <section className="hero" data-step="">
        <PhotoBars count={6} alt={hero.alt} className="hero-stage">
          <HeroPhoto />
        </PhotoBars>
        <div className="hero-text">
          <h1>
            {hero.titleLines.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h1>
          <p className="hero-facts">
            <strong>{judoFacts.days} {judoFacts.time}</strong>
            <span>{hero.where}</span>
            <span>{hero.free}</span>
          </p>
          <div className="hero-actions">
            <Link href={trial.href} className="btn btn-red">
              <span>{trial.label}</span>
            </Link>
            <Link href={hero.secondary.href} className="btn btn-line">
              <span>{hero.secondary.label}</span>
            </Link>
          </div>
        </div>
        <div className="hero-safety">
          <p className="type-large">{safety.title}</p>
          <p>{safety.text}</p>
        </div>
      </section>

      <section className="judo" id="judo" data-step="">
        <Week days={["mån", "tis", "ons", "tor", "fre", "lör", "sön"]} active={0} className="judo-week">
          <div className="judo-facts">
            <h2>
              {judoFacts.days} <span>{judoFacts.time}</span>
            </h2>
            <address className="judo-place">
              <p className="type-medium">{address.hall}</p>
              <p>{address.street}, {address.city}</p>
              <p>{judo.walk}</p>
              <a href={mapLink} className="link">{judo.map}</a>
            </address>
            <dl className="judo-prices">
              {judo.prices.map((price) => (
                <div key={price.amount}>
                  <dt>{price.amount}</dt>
                  <dd>{price.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Week>
        <p className="type-large judo-freedom">
          {judo.freedom.map((line) => (
            <span key={line}>{line} </span>
          ))}
        </p>
      </section>

      <section className="trainer" data-step="">
        <PhotoBars count={3} alt={trainer.alt} className="trainer-photo">
          <Image src={trainer.image} alt="" fill sizes="(max-width: 767px) 120vw, 50vw" />
        </PhotoBars>
        <div className="trainer-text">
          <h2 className="type-huge">
            {trainer.nameLines.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h2>
          <p className="type-medium">{trainer.role}</p>
          {trainer.text.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </section>

      <section className="first" data-step="">
        <h2 className="type-title">{firstTime.title}</h2>
        <ol className="first-steps">
          {firstTime.steps.map((step, n) => (
            <li key={step.title} style={i(n)}>
              <span className="first-bar" aria-hidden="true">
                <i />
                <span>{n + 1}</span>
              </span>
              <div>
                <h3 className="type-medium">{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link href={trial.href} className="btn btn-red first-action">
          <span>{trial.label}</span>
        </Link>
      </section>

      <section className="holiday" id="lov" data-step="">
        <div className="holiday-stage">
          <ul className="holiday-bars">
            {holiday.sports.map((sport, n) => (
              <li key={sport.name} className="holiday-bar" style={{ ...i(n), "--col": n % 3 } as CSSProperties}>
                <Window>
                  <Image
                    src={sport.image}
                    alt={sport.alt}
                    fill
                    sizes={sport.image.includes("Landscape") ? "(max-width: 1023px) 190vw, 80vw" : "(max-width: 1023px) 85vw, 36vw"}
                    style={{ objectPosition: sport.focus }}
                  />
                </Window>
                <span className="holiday-name">{sport.name}</span>
              </li>
            ))}
          </ul>
          <h2 className="type-huge holiday-title">
            {holiday.titleLines.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h2>
        </div>
      </section>

      <section className="next" data-step="">
        <div className="next-about">
          <p className="type-large next-intro">{holiday.text}</p>
          <div className="next-leaders">
            <p className="type-large">{holiday.leaders}</p>
            <p>{holiday.noDemands}</p>
          </div>
          <div className="bar leader-bar" style={i(0)}>
            <Window>
              <Image src={holiday.leaderImage} alt={holiday.leaderAlt} fill sizes="(max-width: 767px) 170vw, 65vw" />
            </Window>
          </div>
        </div>
        <div className="next-activity">
          <Week days={["mån 1", "tis 2", "ons 3", "tor 4", "fre 5"]} active={activity?.weekday} className="next-week" />
          <div className="next-text">
            {activity ? (
              <>
                <h3 className="type-title">
                  {holiday.nextTitle} {activity.date}
                </h3>
                <p className="type-medium">
                  {activity.title}, {activity.time}
                </p>
                <p>{activity.place}</p>
                <p className="type-small">Exempel. Inte en riktig aktivitet.</p>
              </>
            ) : (
              <>
                <h3 className="type-title">{holiday.emptyTitle}</h3>
                <p className="type-medium">
                  {SAMPLE_HOLIDAY}
                </p>
              </>
            )}
            <Link href={holiday.all.href} className="link">
              {holiday.all.label}
            </Link>
          </div>
          <SignupForm />
        </div>
      </section>
    </>
  )
}
