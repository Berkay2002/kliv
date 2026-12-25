"use client"

import { useState, type FormEvent } from "react"
import { homePage } from "@/config/content"

const text = homePage.newsletter

export function MejlForm() {
  const [sending, setSending] = useState(false)
  const [answer, setAnswer] = useState<{ ok: boolean; message: string } | null>(null)

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setSending(true)
    setAnswer(null)
    try {
      const response = await fetch("/api/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: new FormData(form).get("email") }),
        signal: AbortSignal.timeout(10_000),
      })
      const { message } = await response.json()
      setAnswer({ ok: response.ok, message })
      if (response.ok) form.reset()
    } catch {
      setAnswer({ ok: false, message: "Vi når inte servern just nu. Försök igen senare." })
    }
    setSending(false)
  }

  return (
    <form className="mejl" onSubmit={send}>
      <h3 className="mejl-rubrik">{text.title}</h3>
      <label htmlFor="mejl-epost">{text.label}</label>
      <div className="mejl-rad">
        <input id="mejl-epost" name="email" type="email" required autoComplete="email" enterKeyHint="send" aria-describedby="mejl-svar" />
        <button type="submit" className="knapp knapp-svart" disabled={sending}>
          <span>{sending ? text.sending : text.button}</span>
        </button>
      </div>
      <p id="mejl-svar" role="status" className="mejl-svar" data-fel={answer && !answer.ok ? "" : undefined}>
        {answer?.message}
      </p>
    </form>
  )
}
