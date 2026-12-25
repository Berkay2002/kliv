"use client"

import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react"
import { flushSync } from "react-dom"
import { formTexts } from "@/config/content"
import { HONEYPOT } from "@/lib/honeypot"
import { sendForm, type Answer } from "@/lib/send-form"
import { goTo } from "./go-to"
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
  /**
   * The name of a form that becomes a mail to a person, so it must not be sent twice. When the visitor returns from another page
   * it has what was typed, or tells how it went. When nobody knows if it arrived, the button is gone.
   */
  keep?: string
  /** Takes the place of the form after the server has said yes, so it can't be sent twice. The focus moves there. */
  done?: ReactNode
  /** Takes the place of the form when the server says 404: there is nothing left to do here. */
  gone?: ReactNode
}

/** When to say that it still goes on. */
const SLOW_MS = 4000

/** After Back the browser scrolls to where the visitor was, a moment after the form has come back. What we show must come later. */
const BACK_MS = 100

/** Shows what took the place of a form. One that fills most of a phone is read from its beginning. */
function showEnd(element: HTMLElement | null) {
  element?.focus({ preventScroll: true })
  element?.scrollIntoView({ block: element.offsetHeight > innerHeight / 2 ? "start" : "nearest" })
}

/** What was typed in the forms with `keep`, by field name. Only in memory: it is gone when the tab closes or the form is sent. */
const typed = new Map<string, string>()

interface Sending {
  to: string
  startedAt: number
  answer: Promise<Answer>
}

/** What the forms with `keep` have sent, until the visitor has seen how it went. Only in memory, like `typed`. */
const sendings = new Map<string, Sending>()

function keepTyped(form: HTMLFormElement) {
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
  const element = useRef<HTMLFormElement>(null)

  const setUp = useCallback((form: HTMLFormElement) => {
    element.current = form
    // The server's messages replace the browser's, which can be in another language than the page.
    form.noValidate = true
    const stop = keep && keepTyped(form)
    return () => {
      element.current = null
      if (stop) stop()
    }
  }, [keep])

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    const data = new FormData(event.currentTarget)
    const sending = { to: String(data.get("email") ?? "").trim(), startedAt: Date.now(), answer: sendForm(action, values(data), method, timeout) }
    if (keep) sendings.set(keep, sending)
    follow(sending)
  }

  async function follow({ to, startedAt, answer }: Sending) {
    const form = element.current!
    busy.current = true
    setSending(true)
    setAnswer(null)
    setSentTo(to)
    const timer = setTimeout(() => {
      flushSync(() => setSlow(true))
      element.current?.querySelector(".form-answer")?.scrollIntoView({ block: "nearest" })
    }, Math.max(BACK_MS, startedAt + SLOW_MS - Date.now()))
    const result = await answer
    clearTimeout(timer)
    // The visitor is on another page. This form's next life tells them.
    if (keep && !element.current) return
    busy.current = false
    if (keep && !result.unsure) sendings.delete(keep)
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
      if (wrong) goTo(wrong)
      else {
        // The message stands under the button, which can be the last thing on a small screen.
        const message = form.querySelector<HTMLElement>(".form-answer")!
        message.scrollIntoView({ block: "nearest" })
        // The button that had the focus is gone.
        if (keep && result.unsure) message.focus()
      }
      onFail?.(result)
    }
  }

  useEffect(() => {
    const before = keep && sendings.get(keep)
    const settled = new Promise((resolve) => setTimeout(resolve, BACK_MS))
    if (before) follow({ ...before, answer: settled.then(() => before.answer) })
    // Only when the form comes back. What is sent later is followed by `submit`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const end = answer?.ok ? done : answer?.status === 404 ? gone : undefined
  if (end) return <div ref={showEnd} tabIndex={-1} className="form-done"><SentTo value={sentTo}>{end}</SentTo></div>

  // A message that already stands at its field, where the focus is, isn't said twice.
  const isLost = !!keep && !!answer?.unsure
  const message = isLost ? formTexts.unknown : answer && !Object.values(answer.errors).includes(answer.message) ? answer.message : ""

  return (
    <form ref={setUp} action={action} method="post" onSubmit={submit} className={`form ${className}`} data-not-sent={!!message && !Object.keys(answer!.errors).length || undefined}>
      <FormErrors value={answer?.errors ?? {}}>{children}</FormErrors>
      <div className="visually-hidden" aria-hidden="true">
        <label>
          Fyll inte i det här
          <input name={HONEYPOT} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {/* Not `disabled`: that would drop the keyboard focus. */}
      {!isLost && (
        <button type="submit" className={`btn btn-${buttonColor}`} aria-disabled={sending}>
          <span>{sending ? formTexts.sending : button}</span>
        </button>
      )}
      <p role="status" tabIndex={-1} className="form-answer" data-about-fields={!!answer && Object.keys(answer.errors).length > 0 || undefined}>{slow ? formTexts.stillSending : withLinks(message)}</p>
    </form>
  )
}
