import type { ReactNode } from "react"
import type { LegalPage } from "@/config/legal"
import { PageHead } from "./PageHead"

const date = new Intl.DateTimeFormat("sv-SE", { dateStyle: "long", timeZone: "UTC" })

/** An e-mail address in the text becomes a link. The capture group puts the addresses at the odd places. */
const withLinks = (text: string) =>
  text.split(/([\w.-]+@[\w-]+\.\w+)/).map((part, i) => (i % 2 ? <a key={i} href={`mailto:${part}`}>{part}</a> : part))

/** Lines that start with "– " become one list. */
function Text({ lines }: { lines: string[] }) {
  const blocks: (string | string[])[] = []
  for (const line of lines) {
    if (!line.startsWith("– ")) blocks.push(line)
    else if (Array.isArray(blocks.at(-1))) (blocks.at(-1) as string[]).push(line.slice(2))
    else blocks.push([line.slice(2)])
  }
  return blocks.map((block, i) =>
    typeof block === "string" ? <p key={i}>{withLinks(block)}</p> : <ul key={i}>{block.map((item) => <li key={item}>{withLinks(item)}</li>)}</ul>,
  )
}

/** A long text with a contents list, for the pages in config/legal.ts. `children` ends the page. */
export function TextPage({ page, children }: { page: LegalPage; children?: ReactNode }) {
  return (
    <>
      <PageHead title={page.title} text={page.summary} />
      <div className="text">
        <nav className="text-contents" aria-label="Innehåll">
          <ul>
            {page.sections.map(({ title }, i) => <li key={title}><a href={`#del-${i + 1}`}>{title}</a></li>)}
          </ul>
        </nav>
        <div className="text-body">
          {page.sections.map(({ title, text }, i) => (
            <section key={title}>
              <h2 id={`del-${i + 1}`} className="type-medium">{title}</h2>
              <Text lines={text} />
            </section>
          ))}
          {children}
          <p className="type-small text-date">Ändrad {date.format(new Date(page.updated))}</p>
        </div>
      </div>
    </>
  )
}
