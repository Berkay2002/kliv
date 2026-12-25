import type { CSSProperties, ReactNode } from "react"

interface WeekProps {
  /** Labels in the bars, for example "mån" or "mån 1". Give the same facts as text too: the bars are hidden from screen readers. */
  days: string[]
  /** Index of the day that has stepped forward. Leave out when nothing is planned. */
  active?: number
  /** Index of the last day, when the activity goes on for several. The days after `active` step forward too, in black. */
  until?: number
  className?: string
  children?: ReactNode
}

/** A week drawn as the bars of the club's mark. The day with an activity has stepped forward and is red. */
export function Week({ days, active, until = active, className = "", children }: WeekProps) {
  return (
    <div className={`week ${className}`} style={{ "--days": days.length } as CSSProperties}>
      {days.map((day, i) => (
        <span key={day} className="day" data-active={i === active || undefined} data-along={i > active! && i <= until! || undefined} aria-hidden="true" style={{ gridColumn: i + 1 }}>
          <span className="day-bar" />
          <span className="day-name">{day}</span>
        </span>
      ))}
      {children}
    </div>
  )
}
