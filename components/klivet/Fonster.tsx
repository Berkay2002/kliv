import type { ReactNode } from "react"

/** The inside of a photo bar: its shadow, the window that steps, and the photo that stands still behind it. */
export function Fonster({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="skugga" />
      <div className="fonster">
        <div className="motvikt">{children}</div>
      </div>
    </>
  )
}
