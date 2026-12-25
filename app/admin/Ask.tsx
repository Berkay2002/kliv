"use client"

import { useEffect, useRef, useState } from "react"
import type { Answer } from "@/lib/send-form"

/** Something that can't be undone, so it is asked about once more. */
export interface Question {
  title: string
  text: string
  button: string
  /** Said while it happens. */
  busy: string
  run: () => Promise<Answer>
  onDone: (answer: Answer) => void
}

export const isSignedOut = ({ status }: Answer) => status === 401 || status === 403

/** Signing in elsewhere keeps this page, and what is written on it, as it is. */
export function SignIn({ then }: { then: string }) {
  return <p>Det du har skrivit är kvar. <a className="admin-signin" href="/admin" target="_blank">Logga in i en ny flik</a>. {then}</p>
}

/** `onClose` gets the last answer when it went wrong, otherwise nothing. */
export function Ask({ title, text, button, busy, run, onDone, onClose }: Question & { onClose: (failed?: Answer) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [working, setWorking] = useState(false)
  const [failed, setFailed] = useState<Answer>()
  // The calendar no longer has it, or it is already decided: trying again can't help.
  const isOver = failed && [400, 404, 409].includes(failed.status)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    heading.current?.focus() // Not a button, so that a stray Enter decides nothing.
    return () => element?.close()
  }, [])

  async function go() {
    if (working) return
    setWorking(true)
    const answer = await run()
    setWorking(false)
    if (!answer.ok) return setFailed(answer)
    dialog.current?.close()
    onDone(answer)
  }

  function close() {
    dialog.current?.close() // Gives the focus back to the button that opened it.
    onClose(failed)
  }

  return (
    <dialog ref={dialog} className="ask" aria-labelledby="ask-title" onCancel={(event) => { event.preventDefault(); if (!working) close() }}>
      <h2 id="ask-title" ref={heading} tabIndex={-1} className="type-medium">{title}</h2>
      <div role="status" className="ask-text">
        {working ? <p>{busy}</p> : failed ? <p><strong>{failed.message}</strong></p> : <p>{text}</p>}
        {!working && failed && isSignedOut(failed) && <SignIn then="Kom sedan tillbaka hit och försök igen." />}
      </div>
      <div className="admin-actions">
        {!isOver && (
          <button type="button" className="btn btn-black" aria-disabled={working} onClick={go}>
            <span>{working ? "Vänta" : failed ? "Försök igen" : button}</span>
          </button>
        )}
        {!working && <button type="button" className="btn btn-line" onClick={close}><span>{failed ? "Stäng" : "Avbryt"}</span></button>}
      </div>
    </dialog>
  )
}
