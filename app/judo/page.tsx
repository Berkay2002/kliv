import Image from "next/image"
import Link from "next/link"
import { Fragment, type CSSProperties } from "react"
import { JsonLd } from "@/components/JsonLd"
import { PageHead } from "@/components/PageHead"
import { Week } from "@/components/Week"
import { judoFacts, judoPage, organizationInfo, trial } from "@/config/content"
import { pageMetadata, shareImages } from "@/lib/metadata"
import { breadcrumbData } from "@/lib/structured-data"
import { CopyButton } from "./CopyButton"
import { HallMap } from "./HallMap"
import "./judo.css"

const { search, title, where, free, then, photo, training, price, firstTime, payment, safety, trainer, findUs, end } = judoPage
// A pin, not directions: Google doesn't know the lift at the metro and says 10 minutes instead of 3 (tried 2026-12-25).
const { address, mapLink } = organizationInfo

export const metadata = pageMetadata({ ...search, path: "/judo", image: shareImages.judo })

const lines = (texts: string[]) => texts.map((text) => <span key={text}>{text} </span>)
const trialButton = <Link href={trial.href} className="btn btn-red"><span>{trial.label}</span></Link>

export default function JudoPage() {
  return (
    <div className="judo-page">
      <JsonLd data={breadcrumbData(["Judo", "/judo"])} />

      <PageHead title={title} photo={photo}>
        <p className="lines">
          <strong>{judoFacts.days} {judoFacts.time}</strong>
          <span>{where}</span>
          <span>{free} <span>{then}</span></span>
        </p>
        {trialButton}
      </PageHead>

      <section className="training" data-step="" data-left={judoFacts.weekday > 3 || undefined} style={{ "--active": judoFacts.weekday } as CSSProperties}>
        <Week days={["mån", "tis", "ons", "tor", "fre", "lör", "sön"]} active={judoFacts.weekday}>
          <div className="training-head">
            <h2 className="type-title">{training.title}</h2>
            <div className="training-age">
              <p>{training.age.text}</p>
              <Link href={trial.href} className="link">{training.age.link}</Link>
            </div>
          </div>
          <div className="training-facts">
            <p className="training-start"><strong className="type-huge">{judoFacts.start}</strong> <span>{training.start}</span></p>
            <p className="training-end"><strong className="type-huge">{judoFacts.end}</strong> <span>{training.end}</span></p>
            <address className="training-place">
              <p className="type-medium">{address.hall}</p>
              <p><span className="street">{address.street},</span> {address.city}</p>
              <a href="#hitta" className="link">{training.findUs}</a>
            </address>
            <p className="type-medium training-freedom">{training.freedom}</p>
          </div>
        </Week>
      </section>

      <section className="coach">
        <div className="coach-safety">
          <h2 className="type-title">{safety.title}</h2>
          <p className="type-medium">{safety.text}</p>
        </div>
        <Image src={trainer.image} alt={trainer.alt} width={828} height={890} sizes="(max-width: 767px) 100vw, 50vw" className="coach-photo" />
        <div className="coach-text">
          <h2 className="type-title">{trainer.name}</h2>
          <p className="type-medium">{trainer.role}</p>
          {trainer.text.map((line) => <p key={line}>{line}</p>)}
        </div>
      </section>

      <section className="price">
        <h2 className="type-title lines">
          <span>{price.title} </span>
          <span>{price.before} <strong className="type-huge">{judoFacts.price}</strong> {price.after}</span>
        </h2>
        <p>{price.text}</p>
        <a href="#betala" className="link">{price.payment}</a>
      </section>

      <section className="trying">
        <h2 className="type-title">{firstTime.title}</h2>
        <ol className="stairs">
          {firstTime.steps.map((step, i) => (
            <li key={step.title} style={{ "--i": i } as CSSProperties}>
              <h3 className="type-medium">{step.href ? <Link href={step.href}>{step.title}</Link> : step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="find" id="hitta">
        <div className="find-text">
          <h2 className="type-title">{findUs.title}</h2>
          <address>
            <p className="type-medium">{address.hall}</p>
            <p><span className="street">{address.street},</span> <span className="find-city">{address.postalCode} {address.city}</span></p>
          </address>
          <p>{findUs.walk}</p>
          <a href={mapLink} className="link">{findUs.map}</a>
        </div>
        <figure className="find-map">
          <a href={mapLink}>
            <HallMap />
            <span className="visually-hidden">{findUs.map}</span>
          </a>
          <figcaption><a href="https://www.openstreetmap.org/copyright">{findUs.drawing.source}</a></figcaption>
        </figure>
      </section>

      <section className="payment" id="betala">
        <div>
          <h2 className="type-title">{payment.title}</h2>
          <p>{payment.text}</p>
        </div>
        <dl className="slip">
          <div>
            <dt>{payment.bankgiro}</dt>
            <dd className="slip-number"><strong className="type-huge">{judoFacts.bankgiro.split(/(?<=-)/).map((part) => <Fragment key={part}><wbr />{part}</Fragment>)}</strong> <CopyButton text={judoFacts.bankgiro} /></dd>
          </div>
          <div className="slip-short">
            <dt>{payment.amount}</dt>
            <dd><strong>{judoFacts.price}</strong></dd>
          </div>
          <div>
            <dt>{payment.message}</dt>
            <dd><strong>{payment.example}</strong><p className="lines">{lines(payment.exampleText)}</p></dd>
          </div>
          <div className="slip-short">
            <dt>{payment.deadline}</dt>
            <dd><strong>{payment.deadlineText}</strong></dd>
          </div>
        </dl>
      </section>

      <section className="ending">
        <h2 className="type-title lines">{lines(end.titleLines)}</h2>
        <p>{end.text}</p>
        {trialButton}
      </section>
    </div>
  )
}
