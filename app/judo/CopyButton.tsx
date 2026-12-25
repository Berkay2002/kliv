"use client"

import { useState } from "react"
import { judoPage } from "@/config/content"

const { bankgiro, copy, copied } = judoPage.payment

/** Copies the bankgiro number. Without JavaScript it is hidden, and one tap on the number selects it. */
export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <>
      <button
        type="button"
        className="link copy"
        aria-label={done ? undefined : `${copy} ${bankgiro.toLowerCase()}`}
        // If the browser says no, the label stays the same and the number can still be selected.
        onClick={() => navigator.clipboard?.writeText(text).then(() => setDone(true), () => {})}
        onBlur={() => setDone(false)}
      >
        {done ? copied : copy}
      </button>
      <span role="status" className="visually-hidden">{done && copied}</span>
    </>
  )
}
