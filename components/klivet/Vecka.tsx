import type { CSSProperties, ReactNode } from "react"

interface VeckaProps {
  /** Labels under the days, for example "mån" or "mån 1". */
  days: string[]
  /** Index of the day that has stepped forward. Leave out when nothing is planned. */
  active?: number
  className?: string
  children?: ReactNode
}

/** A week drawn as the bars of the logo. The day with an activity has stepped forward and is red. */
export function Vecka({ days, active, className = "", children }: VeckaProps) {
  return (
    <div className={`vecka ${className}`} style={{ "--dagar": days.length, "--aktiv": (active ?? 0) + 1 } as CSSProperties}>
      {days.map((day, i) => (
        <span key={day} className="dag" data-aktiv={i === active || undefined} aria-hidden="true" style={{ gridColumn: i + 1 }}>
          <span className="dag-stolpe">
            <span className="dag-namn">{day}</span>
          </span>
        </span>
      ))}
      {children}
    </div>
  )
}
