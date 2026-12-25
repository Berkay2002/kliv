"use client"

import { createContext, use, useRef, useState, type ReactNode, type SubmitEvent } from "react"
import { flushSync } from "react-dom"
import { formTexts } from "@/config/content"
import { HONEYPOT } from "@/lib/honeypot"
import { sendForm, type Answer } from "@/lib/send-form"
import { withLinks } from "./with-links"

/** The server's message per field name. Field reads its own. */
export const FormErrors = createContext<Record<string, string>>({})

const SentTo = createContext("")

/** Inside `done`: the address that the visitor wrote, so that a typing mistake is seen. It never leaves the browser that sent it. */
export const SentAddress = () => <strong className="sent-address">{use(SentTo)}</strong>

interface FormProps {
  /** One of our API routes. Also the address of the plain form when JavaScript is missing. */
  action: string
  button: string
  /** Only the trial button is red. */
  buttonColor?: "black" | "red"
  /** The fields, and a heading if the form needs one. */
  children: ReactNode
  className?: string
  /** For admin routes that change something. */
  method?: "POST" | "PUT"
  /** What to send, when it isn't just the text of every field. */
  values?: (data: FormData) => object
  /** After the server has said yes. */
  onDone?: (answer: Answer) => void
  /** After the message is shown, when the server has said no or nothing. */
  onFail?: (answer: Answer) => void
  /** How long to wait for an answer, in milliseconds. */
  timeout?: number
  /** Bring back what was typed when the visitor returns from another page. */
  keep?: boolean
  /** Takes the place of the form after the server has said yes, so it can't be sent twice. The focus moves there. */
  done?: ReactNode
  /** Takes the place of the form when the server says 404: there is nothing left to do here. */
  gone?: ReactNode
}

/** When to say that it still goes on. */
const SLOW_MS = 4000

const takeFocus = (element: HTMLElement | null) => element?.focus()

/** What was typed in the forms with `keep`, by field name. Only in memory: it is gone when the tab closes or the form is sent. */
const typed = new Map<string, string>()

/** The server's messages replace the browser's, which can be in another language than the page. */
function setUp(form: HTMLFormElement | null) {
  if (form) form.noValidate = true
}

function setUpAndKeep(form: HTMLFormElement) {
  setUp(form)
  const fields = [...form.elements].filter((field): field is HTMLInputElement => "value" in field && "name" in field && !!field.name && field.name !== HONEYPOT && (field as HTMLInputElement).type !== "hidden")
  for (const field of fields) {
    if (!typed.get(field.name)) continue
    field.value = typed.get(field.name)!
    field.closest("details")?.setAttribute("open", "")
  }
  return () => fields.forEach((field) => typed.set(field.name, field.value))
}

/** Sends its fields to our API, shows what the server answers, and keeps what was typed when something is wrong. */
export function Form({ action, button, buttonColor = "black", children, className = "", method = "POST", values = Object.fromEntries, onDone, onFail, timeout, keep, done, gone }: FormProps) {
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [sending, setSending] = useState(false)
  const [slow, setSlow] = useState(false)
  const [sentTo, setSentTo] = useState("")
  const busy = useRef(false)

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    const form = event.currentTarget
    busy.current = true
    setSending(true)
    setAnswer(null)
    const timer = setTimeout(() => setSlow(true), SLOW_MS)
    const data = new FormData(form)
    setSentTo(String(data.get("email") ?? "").trim())
    const result = await sendForm(action, values(data), method, timeout)
    clearTimeout(timer)
    busy.current = false
    // At once, so that the field to move to is marked and has its message when focus arrives.
    flushSync(() => {
      setSending(false)
      setSlow(false)
      setAnswer(result)
    })
    if (result.ok) {
      form.reset()
      typed.clear()
      onDone?.(result)
    } else {
      const wrong = form.querySelector<HTMLElement>('[aria-invalid="true"]')
      if (wrong) wrong.focus()
      // The message stands under the button, which can be the last thing on a small screen.
      else form.querySelector(".form-answer")?.scrollIntoView({ block: "nearest" })
      onFail?.(result)
    }
  }

  const end = answer?.ok ? done : answer?.status === 404 ? gone : undefined
  if (end) return <div ref={takeFocus} tabIndex={-1} className="form-done"><SentTo value={sentTo}>{end}</SentTo></div>

  // A message that already stands at its field, where the focus is, isn't said twice.
  const message = answer && !Object.values(answer.errors).includes(answer.message) ? answer.message : ""

  return (
    <form ref={keep ? setUpAndKeep : setUp} action={action} method="post" onSubmit={submit} className={`form ${className}`}>
      <FormErrors value={answer?.errors ?? {}}>{children}</FormErrors>
      <div className="visually-hidden" aria-hidden="true">
        <label>
          Fyll inte i det här
          <input name={HONEYPOT} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {/* Not `disabled`: that would drop the keyboard focus. */}
      <button type="submit" className={`btn btn-${buttonColor}`} aria-disabled={sending}>
        <span>{sending ? formTexts.sending : button}</span>
      </button>
      <p role="status" className="form-answer">{slow ? formTexts.stillSending : withLinks(message)}</p>
    </form>
  )
}
