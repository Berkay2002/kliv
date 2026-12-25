import Image from "next/image"
import Link from "next/link"
import { JsonLd } from "@/components/JsonLd"
import { PageHead } from "@/components/PageHead"
import { aboutPage, board } from "@/config/content"
import { drawnImage, pageMetadata } from "@/lib/metadata"
import { breadcrumbData } from "@/lib/structured-data"
import "./about.css"

const { search, title, text, founded, photo, why, values, team } = aboutPage
const path = "/om-oss"

export const metadata = pageMetadata({ ...search, path, image: drawnImage("/dela/om-oss.png", title) })

export default function AboutPage() {
  return (
    <>
      <JsonLd data={breadcrumbData([title, path])} />
      <PageHead title={title} text={text} photo={{ src: photo.image, alt: photo.alt, focus: photo.focus }}>
        <p>{founded}</p>
      </PageHead>

      <section className="about-why">
        <div>
          <h2 className="type-large">{why.title}</h2>
          {why.text.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <ul>
            {why.links.map(({ label, href }) => <li key={href}><Link href={href} className="link">{label}</Link></li>)}
          </ul>
        </div>
        <Image src={why.image} alt={why.alt} width={1067} height={1600} sizes="(max-width: 1023px) 80vw, 34vw" />
      </section>

      {/* The four bars of the club's mark, one for each thing that the club believes in. */}
      <section className="about-values" data-step="">
        <h2 className="type-large">{values.title}</h2>
        <ul>
          {values.list.map(({ name, text }) => (
            <li key={name} className="moves">
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="about-team">
        <div>
          <h2 className="type-large">{team.title}</h2>
          <p>{team.text}</p>
          <Link href={team.link.href} className="btn btn-black"><span>{team.link.label}</span></Link>
        </div>
        <ul>
          {board.map(({ name, role }) => (
            <li key={name}>
              <strong className="type-medium">{name}</strong>
              <span>{role}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
