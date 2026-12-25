import Image from "next/image"
import type { CSSProperties, ReactNode } from "react"
import { PhotoBars } from "./PhotoBars"

interface PageHeadProps {
  title: string
  /** One sentence. */
  text?: string
  /**
   * One large cut photo. Leave it out on forms, legal pages, errors and admin: they get the small cut.
   * `focus` is a css object-position. Check that no face lands in a gap between the bars.
   */
  photo?: { src: string; alt: string; focus?: string }
  /** Stands in place of the small cut, for example a Week. */
  cut?: ReactNode
  /** What must be on the first screen, for example the trial button. */
  children?: ReactNode
}

/** Top of every page but the start page. */
export function PageHead({ title, text, photo, cut, children }: PageHeadProps) {
  return (
    <header className="page-head">
      {photo ? (
        <PhotoBars count={3} alt={photo.alt} className="page-head-photo">
          <Image src={photo.src} alt="" fill preload fetchPriority="high" sizes="(max-width: 1023px) 150vw, 75vw" style={{ objectPosition: photo.focus }} />
        </PhotoBars>
      ) : cut ?? (
        <div className="page-head-cut" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}
        </div>
      )}
      <div className="page-head-text">
        <h1 className="type-title">{title}</h1>
        {text && <p>{text}</p>}
        {children}
      </div>
    </header>
  )
}
