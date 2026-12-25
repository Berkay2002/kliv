import type { CSSProperties, ReactNode } from "react"

interface PhotoBarsProps {
  count: number
  /** What the photo shows. The bars together are one picture. */
  alt: string
  className: string
  /** The photo, with an empty alt. Repeated in every bar, but loaded once. */
  children: ReactNode
}

/** One photo seen through a row of bars. The css of `className` sets --w, --l and --photo-w on .bar. */
export function PhotoBars({ count, alt, className, children }: PhotoBarsProps) {
  return (
    <div className={className} role="img" aria-label={alt}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="bar" style={{ "--i": i } as CSSProperties}>
          <Window>{children}</Window>
        </div>
      ))}
    </div>
  )
}

/** The inside of a bar: its shadow, the window that steps, and the photo that stands still behind it. */
export function Window({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="shadow" />
      <div className="window">
        <div className="still">{children}</div>
      </div>
    </>
  )
}
