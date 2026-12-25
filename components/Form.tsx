"use client"

import { createContext, useRef, useState, type ReactNode, type SubmitEvent } from "react"
import { flushSync } from "react-dom"
import { formTexts } from "@/config/content"
import { HONEYPOT } from "@/lib/honeypot"
import { sendForm, type Answer } from "@/lib/send-form"

/** The server's message per field name. Field reads its own. */
export const FormErrors = createContext<Record<string, string>>({})

interface FormProps {
  /** One of our API routes. Also the address of the plain form when JavaScript is missing. */
  action: string
  button: string
  /** The fields, and a heading if the form needs one. */
  children: ReactNode
  className?: string
  /** For admin routes that change something. */
  method?: "POST" | "PUT"
  /** What to send, when it isn't just the text of every field. */
  values?: (data: FormData) => object
  /** After the server has said yes. */
  onDone?: () => void
  /** After the message is shown, when the server has said no or nothing. */
  onFail?: (answer: Answer) => void
  /** How long to wait for an answer, in milliseconds. */
  timeout?: number
}

/** Sends its fields to our API, shows what the server answers, and keeps what was typed when something is wrong. */
export function Form({ action, button, children, className = "", method = "POST", values = Object.fromEntries, onDone, onFail, timeout }: FormProps) {
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [sending, setSending] = useState(false)
  const busy = useRef(false)

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    const form = event.currentTarget
    busy.current = true
    setSending(true)
    setAnswer(null)
    const result = await sendForm(action, values(new FormData(form)), method, timeout)
    busy.current = false
    // At once, so that the field to move to is marked and has its message when focus arrives.
    flushSync(() => {
      setSending(false)
      setAnswer(result)
    })
    if (result.ok) {
      form.reset()
      onDone?.()
    } else {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      onFail?.(result)
    }
  }

  // A message that already stands at its field, where the focus is, isn't said twice.
  const message = answer && !Object.values(answer.errors).includes(answer.message) ? answer.message : ""

  return (
    // The server's messages replace the browser's, which can be in another language than the page.
    <form ref={(form) => { if (form) form.noValidate = true }} action={action} method="post" onSubmit={submit} className={`form ${className}`}>
      <FormErrors value={answer?.errors ?? {}}>{children}</FormErrors>
      <div className="visually-hidden" aria-hidden="true">
        <label>
          Fyll inte i det här
          <input name={HONEYPOT} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {/* Not `disabled`: that would drop the keyboard focus. */}
      <button type="submit" className="btn btn-black" aria-disabled={sending}>
        <span>{sending ? formTexts.sending : button}</span>
      </button>
      <p role="status" className="form-answer">{message}</p>
    </form>
  )
}
