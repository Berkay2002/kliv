"use client"

import { use, useId, useState, type ComponentProps } from "react"
import { formTexts } from "@/config/content"
import { FormErrors } from "./Form"

type FieldProps = {
  name: string
  label: string
  /** A short explanation under the label. */
  hint?: string
  /** What is wrong right now, whatever the server has said. Inside Form the server's message is found by name. */
  error?: string | false
  /** The server's message is no longer true, because another field was changed. */
  isRight?: boolean
} & (
  | ({ as?: "input" } & ComponentProps<"input">)
  | ({ as: "textarea" } & ComponentProps<"textarea">)
  | ({ as: "select" } & ComponentProps<"select">)
)

/** Label, hint, error and an input, textarea or select (with <option> children). Fields without `required` are marked optional. */
export function Field({ as: Control = "input", label, hint, error, isRight, ...props }: FieldProps) {
  const id = useId()
  const errors = use(FormErrors)
  const message = error || errors[props.name]
  // Once the visitor has begun to correct the field it no longer looks wrong. The text stays as help, so nothing on the page moves.
  const [correctedAfter, setCorrectedAfter] = useState<object>()
  const isWrong = !!message && (!!error || (!isRight && correctedAfter !== errors))
  const describedBy = [hint && `${id}-hint`, message && `${id}-error`].filter(Boolean).join(" ") || undefined
  // The three elements share the attributes used here, which a union can't express.
  const Tag = Control as "input"

  return (
    <div className="field">
      <label htmlFor={id}>
        {label} {!props.required && <span className="field-hint">{formTexts.optional}</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="field-hint">{hint}</p>}
      {message && (
        <p id={`${id}-error`} className="field-error" data-old={!isWrong || undefined}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 0 20 5v10l-10 5L0 15V5Z" />
            <path d="M10 5v6M10 13v2.2" stroke="#fff" strokeWidth="2.4" />
          </svg>
          {message}
        </p>
      )}
      <Tag onInput={() => setCorrectedAfter(errors)} {...(props as ComponentProps<"input">)} id={id} aria-invalid={isWrong} aria-describedby={describedBy} />
    </div>
  )
}
