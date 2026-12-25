import Image, { getImageProps } from "next/image"
import Link from "next/link"
import type { CSSProperties } from "react"
import { homePage } from "@/config/content"
import { KlivFallback } from "@/components/klivet/KlivFallback"
import { MejlForm } from "@/components/klivet/MejlForm"
import { Vecka } from "@/components/klivet/Vecka"

const { hero, safety, judo, trainer, firstTime, holiday } = homePage

const i = (index: number) => ({ "--i": index }) as CSSProperties

/** SAMPLE DATA for the design only. The real activity comes from Google Calendar. */
const SAMPLE_ACTIVITY = {
  title: "Idrottsdag",
  weekday: 2,
  date: "Onsdag 3 mars",
  time: "10.00–15.00",
  place: "Kärsbyhallen, Norsborg",
}

function HeroPhoto() {
  const wide = getImageProps({ src: hero.image, alt: "", fill: true, sizes: "max(100vw, 134svh)", quality: 75 }).props
  const tall = getImageProps({ src: hero.imagePortrait, alt: "", fill: true, sizes: "100vw", quality: 75 }).props
  return (
    <picture>
      <source media="(max-width: 1023px)" srcSet={tall.srcSet} sizes={tall.sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={wide.src} srcSet={wide.srcSet} sizes={wide.sizes} alt="" fetchPriority="high" decoding="async" />
    </picture>
  )
}

export default async function Home({ searchParams }: { searchParams: Promise<{ tomt?: string }> }) {
  const activity = (await searchParams).tomt === "1" ? null : SAMPLE_ACTIVITY

  return (
    <div className="klivet">
      <KlivFallback />

      <section className="hero" data-kliv="">
        <div className="hero-scen" role="img" aria-label={hero.imageAlt}>
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="stolpe" style={i(n)}>
              <div className="fonster">
                <div className="motvikt">
                  <HeroPhoto />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="hero-text">
          <h1>
            {hero.titleLines.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h1>
          <p className="hero-fakta">
            <strong>{hero.when}</strong>
            <span>{hero.where}</span>
            <span>{hero.free}</span>
          </p>
          <div className="hero-knappar">
            <Link href={hero.primary.href} className="knapp knapp-rod">
              <span>{hero.primary.label}</span>
            </Link>
            <Link href={hero.secondary.href} className="knapp knapp-linje">
              <span>{hero.secondary.label}</span>
            </Link>
          </div>
        </div>
        <div className="hero-trygg">
          <p className="stor">{safety.title}</p>
          <p>{safety.text}</p>
        </div>
      </section>

      <section className="judo" id="judo" data-kliv="">
        <Vecka days={["mån", "tis", "ons", "tor", "fre", "lör", "sön"]} active={0} className="judo-vecka">
          <div className="judo-fakta">
            <h2>
              {judo.day} <span>{judo.time}</span>
            </h2>
            <address className="judo-plats">
              <p className="mellan">{judo.venue}</p>
              <p>{judo.address}</p>
              <p>{judo.walk}</p>
              <a href={judo.map.href} className="lank">{judo.map.label}</a>
            </address>
            <dl className="judo-pris">
              {judo.prices.map((price) => (
                <div key={price.amount}>
                  <dt>{price.amount}</dt>
                  <dd>{price.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Vecka>
        <p className="stor judo-fritt">
          {judo.freedom.map((line) => (
            <span key={line}>{line} </span>
          ))}
        </p>
      </section>

      <section className="tranare" data-kliv="">
        <div className="tranare-bild" role="img" aria-label={trainer.imageAlt}>
          {[0, 1, 2].map((n) => (
            <div key={n} className="stolpe" style={i(n)}>
              <div className="fonster">
                <div className="motvikt">
                  <Image src={trainer.image} alt="" fill sizes="(max-width: 767px) 120vw, 50vw" />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="tranare-text">
          <h2 className="jatte">
            {trainer.nameLines.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h2>
          <p className="mellan">{trainer.role}</p>
          {trainer.text.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </section>

      <section className="forsta" data-kliv="">
        <h2 className="rubrik">{firstTime.title}</h2>
        <ol className="forsta-steg">
          {firstTime.steps.map((step, n) => (
            <li key={step.title} style={i(n)}>
              <span className="forsta-stolpe" aria-hidden="true">
                <i />
                <span>{n + 1}</span>
              </span>
              <div>
                <h3 className="mellan">{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link href={hero.primary.href} className="knapp knapp-rod forsta-knapp">
          <span>{hero.primary.label}</span>
        </Link>
      </section>

      <section className="lov" id="lov" data-kliv="">
        <div className="lov-scen">
          <ul className="lov-stolpar">
            {holiday.sports.map((sport, n) => (
              <li key={sport.name} className="lov-stolpe" style={{ ...i(n), "--k": n % 3 } as CSSProperties}>
                <div className="fonster">
                  <div className="motvikt">
                    <Image
                      src={sport.image}
                      alt={sport.alt}
                      fill
                      sizes={sport.image.includes("Landscape") ? "(max-width: 1023px) 160vw, 75vw" : "(max-width: 1023px) 70vw, 35vw"}
                      style={{ objectPosition: sport.focus }}
                    />
                  </div>
                </div>
                <span className="lov-namn">{sport.name}</span>
              </li>
            ))}
          </ul>
          <h2 className="jatte lov-rubrik">
            {holiday.titleLines.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h2>
        </div>
      </section>

      <section className="nasta" data-kliv="">
        <div className="nasta-om">
          <p className="stor nasta-intro">{holiday.text}</p>
          <div className="nasta-ledare">
            <p className="stor">{holiday.leaders}</p>
            <p>{holiday.noDemands}</p>
          </div>
          <div className="stolpe ledare-stolpe" style={i(0)}>
            <div className="fonster">
              <div className="motvikt">
                <Image src={holiday.leaderImage} alt={holiday.leaderAlt} fill sizes="(max-width: 767px) 170vw, 65vw" />
              </div>
            </div>
          </div>
        </div>
        <div className="nasta-aktivitet">
          <Vecka days={["mån 1", "tis 2", "ons 3", "tor 4", "fre 5"]} active={activity?.weekday} className="nasta-vecka" />
          <div className="nasta-text">
            {activity ? (
              <>
                <h3>{holiday.nextTitle}</h3>
                <p className="rubrik">{activity.date}</p>
                <p className="mellan">
                  {activity.title}, {activity.time}
                </p>
                <p>{activity.place}</p>
                <p className="exempel">Exempel. Inte en riktig aktivitet.</p>
              </>
            ) : (
              <>
                <h3 className="rubrik">{holiday.emptyTitle}</h3>
                <p className="mellan">
                  Nästa lov är {holiday.nextBreak.name}, {holiday.nextBreak.dates}.
                </p>
              </>
            )}
            <Link href={holiday.all.href} className="lank">
              {holiday.all.label}
            </Link>
          </div>
          <MejlForm />
        </div>
      </section>
    </div>
  )
}
