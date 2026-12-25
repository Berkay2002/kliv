"use client"

import Image from "next/image"
import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent, type SyntheticEvent } from "react"
import { flushSync } from "react-dom"
import { ActivityArticle } from "@/app/aktivitet/[id]/ActivityArticle"
import { Field } from "@/components/Field"
import { Form } from "@/components/Form"
import { adminPage } from "@/config/content"
import type { Activity } from "@/lib/activities"
import { isTooFar, shiftDay, tooFar, twoYearsAhead } from "@/lib/activity-dates"
import type { Answer } from "@/lib/send-form"
import { isSignedOut, SignIn } from "./Ask"
import { emptyDraft, formatWhen, fromDraft, isSame, toDraft, toPreview, type Draft } from "./draft"
import { openLayer } from "./layers"
import { canUpload, uploadPicture } from "./upload"

/** Where the tab keeps what is typed. */
export const storageKey = (activity?: Activity) => `aktivitet:${activity?.id ?? "ny"}`

const savedDraft = (activity?: Activity) => (activity ? toDraft(activity) : emptyDraft)

/** What was typed and not saved, if anything. Leave out the activity for a new one. */
export function keptDraft(activity?: Activity): Draft | undefined {
  const kept = sessionStorage.getItem(storageKey(activity))
  if (!kept) return
  const draft: Draft = { ...savedDraft(activity), ...JSON.parse(kept) }
  return isSame(draft, savedDraft(activity)) ? undefined : draft
}

const NEW_ID = "aktivitet-id"

/** The browser names a new activity, and only once. So however often it is saved, it is the same one in the calendar. */
export function newId(): string {
  const id = sessionStorage.getItem(NEW_ID) ?? crypto.randomUUID().replaceAll("-", "")
  sessionStorage.setItem(NEW_ID, id)
  return id
}

export function forgetDraft(activity?: Activity) {
  sessionStorage.removeItem(storageKey(activity))
  if (!activity) sessionStorage.removeItem(NEW_ID)
}

/** How a save goes when it has no yes yet: no answer, we look in the list, it isn't there, or the list can't be read. */
export type SaveState = "saving" | "looking" | "missing" | "unknown"
/** It can still be saved. */
export const isBusy = (state?: SaveState) => state === "saving" || state === "looking"

/** For a new activity, and for a change. */
const listTexts = {
  looking: ["Vänta lite. Vi tittar om aktiviteten är sparad.", "Vänta lite. Vi tittar om ändringen är sparad."],
  missing: ["Aktiviteten är inte sparad. Spara igen.", "Ändringen är inte sparad. Spara igen."],
  unknown: ["Vi vet inte om aktiviteten är sparad. Spara igen om en stund. Den kan inte bli dubbel.", "Vi vet inte om ändringen är sparad. Spara igen om en stund."],
}

/** After this nothing happens with a save any more: the server gives up on the calendar before that. */
export const SAVE_MS = 20_000

const showOnScreen = (element: HTMLElement | null) => element?.scrollIntoView({ block: "nearest" })

interface ActivityFormProps {
  /** Leave out for a new one. */
  activity?: Activity
  /** The page keeps it, because a save goes on when the form is closed. */
  save?: SaveState
  onSave: () => void
  onAnswer: (answer: Answer, sent: Draft) => void
  /** Wants to throw away what is written. The parent asks first, and then shows a fresh form. */
  onRestart: () => void
}

/** What is typed is also kept in the tab's own storage: a phone can throw the page away while someone signs in elsewhere. */
export function ActivityForm({ activity, save, onSave, onAnswer, onRestart }: ActivityFormProps) {
  const key = storageKey(activity)
  const [{ initial, isRestored }] = useState(() => {
    const kept = keptDraft(activity)
    return { initial: kept ?? savedDraft(activity), isRestored: Boolean(kept) }
  })
  const [draft, setDraft] = useState(initial)
  const [failed, setFailed] = useState<Answer>()
  const [uploading, setUploading] = useState(false)
  /** What was in the form when it was saved last. */
  const [sent, setSent] = useState(initial)

  useEffect(() => {
    if (draft !== initial) sessionStorage.setItem(key, JSON.stringify(draft))
  }, [draft, initial, key])

  const read = (data: FormData) => ({ ...emptyDraft, allDay: "", ...Object.fromEntries(data) }) as Draft

  /** What the main button does before it can save. */
  function holdBack(event: SyntheticEvent) {
    if (save === "saving") return // Form itself sends only once.
    if (!uploading && save !== "looking") {
      setFailed(undefined)
      setSent(draft)
      return onSave()
    }
    event.preventDefault()
    event.stopPropagation()
  }

  const button = uploading ? "Laddar upp bilden" : save === "looking" ? "Tittar i listan" : activity ? "Spara ändringen" : "Spara aktiviteten"

  return (
    <div
      className="activity-form"
      onInput={({ target }) => {
        const { form, type } = target as HTMLInputElement
        if (form && type !== "file") setDraft(read(new FormData(form)))
      }}
      onSubmitCapture={holdBack}
    >
      {isRestored && (
        <p className="activity-kept">
          {/* Not during a save: what is written next would be taken for a change of what is being saved. It keeps its place, so nothing moves. */}
          Här är det du skrev förut. <button type="button" className="link" style={{ visibility: isBusy(save) ? "hidden" : undefined }} onClick={onRestart}>Börja om</button>
        </p>
      )}
      <Form
        action="/api/admin/events"
        method={activity ? "PUT" : "POST"}
        button={button}
        values={(data) => ({ id: activity?.id ?? newId(), ...fromDraft(read(data)) })}
        timeout={SAVE_MS}
        // The text below says what to do. The form's own is for mails: never send it again.
        className={failed?.unsure ? "is-unsure" : ""}
        onDone={(answer) => onAnswer(answer, draft)}
        onFail={(answer) => { setFailed(answer); onAnswer(answer, draft) }}
      >
        <Field name="title" label="Namn" required defaultValue={initial.title} autoComplete="off" />
        <When draft={draft} initial={initial} sent={sent} />
        {/* An address is wider than a phone, so the field can grow. A new line in it counts as a space. */}
        <Field as="textarea" rows={2} name="location" label="Plats" required defaultValue={initial.location} autoComplete="off" />
        <fieldset className="activity-part">
          <legend>Ålder, pris och anmälan</legend>
          <p>Det du lämnar tomt visas inte på sidan.</p>
          <Field name="age" label="Ålder" hint="Till exempel 7–12, från 7 eller alla barn" defaultValue={initial.age} autoComplete="off" />
          <Field name="price" label="Pris i kronor" hint="Skriv 0 om det är gratis" inputMode="numeric" defaultValue={initial.price} autoComplete="off" />
          <Field as="select" name="signup" label="Anmälan" defaultValue={initial.signup}>
            <option value="">Inte ifyllt</option>
            <option value="no">Behövs inte</option>
            <option value="yes">Behövs</option>
          </Field>
        </fieldset>
        <Field as="textarea" name="text" label="Text" hint="Vad får barnen göra? Vad ska de ta med?" required defaultValue={initial.text} />
        <Pictures draft={draft} onChoose={(image) => setDraft((now) => ({ ...now, image }))} uploading={uploading} setUploading={setUploading} />
        <fieldset className="activity-part">
          <legend>Knapp på sidan</legend>
          <Field name="linkText" label="Text på knappen" defaultValue={initial.linkText} autoComplete="off" />
          <Field name="link" label="Länk" defaultValue={initial.link} hint="Börjar med https://" inputMode="url" autoCapitalize="none" autoCorrect="off" autoComplete="off" />
        </fieldset>
        <Preview draft={draft} />
      </Form>
      {failed && isSignedOut(failed) && <SignIn then="Kom sedan tillbaka hit och spara igen." />}
      <div role="status">
        {save && save !== "saving" && <p key={save} ref={showOnScreen} className="activity-in-list">{listTexts[save][activity ? 1 : 0]}</p>}
      </div>
    </div>
  )
}

const whenFields = ["allDay", "start", "startTime", "end", "endTime"] as const

function When({ draft, initial, sent }: { draft: Draft; initial: Draft; sent: Draft }) {
  const preview = toPreview(draft)
  const allDay = draft.allDay !== ""
  // They depend on each other: an end that was too early is right when the start is moved.
  const isRight = !!preview && whenFields.some((name) => draft[name] !== sent[name])
  // Said at once, not only when it is saved. A year that is half typed, such as 0202, isn't too far away.
  const farStart = isTooFar(draft.start) && tooFar
  const farEnd = isTooFar(draft.end) && tooFar

  return (
    <fieldset className="activity-part form-when">
      <legend>När</legend>
      <label className="activity-check">
        <input type="checkbox" name="allDay" defaultChecked={initial.allDay !== ""} />
        Bara dag, ingen tid
      </label>
      <Field name="start" label="Första dag" type="date" required defaultValue={initial.start} max={shiftDay(twoYearsAhead(), -1)} error={farStart} isRight={isRight} />
      <Field name="end" label="Sista dag" type="date" min={draft.start} max={shiftDay(twoYearsAhead(), -1)} defaultValue={initial.end} error={farEnd} isRight={isRight} />
      <div hidden={allDay}><Field name="startTime" label="Börjar" type="time" required defaultValue={initial.startTime} isRight={isRight} /></div>
      <div hidden={allDay}><Field name="endTime" label="Slutar" type="time" defaultValue={initial.endTime} isRight={isRight} /></div>
      <p className="activity-reads">{preview && !farStart && !farEnd && <>Besökarna ser: <strong>{formatWhen(preview)}</strong></>}</p>
    </fieldset>
  )
}

interface PicturesProps {
  draft: Draft
  onChoose: (src: string) => void
  uploading: boolean
  setUploading: (value: boolean) => void
}

function Pictures({ draft, onChoose, uploading, setUploading }: PicturesProps) {
  const [message, setMessage] = useState("")
  // A picture that isn't in the club's list: uploaded now, or already on the activity.
  const [own, setOwn] = useState(draft.image)
  const pictures = [{ name: "Ingen bild", src: "" }, ...adminPage.pictures]
  if (own && !pictures.some(({ src }) => src === own)) pictures.push({ name: "Egen bild", src: own })

  async function upload({ currentTarget: input }: ChangeEvent<HTMLInputElement>) {
    const file = input.files?.[0]
    if (!file) return
    setMessage("")
    setUploading(true)
    try {
      const src = await uploadPicture(file)
      setOwn(src)
      onChoose(src)
      setMessage("Bilden är uppladdad och vald.")
    } catch (error) {
      setMessage((error as Error).message)
    }
    setUploading(false)
    input.value = "" // So that the same file can be tried again.
  }

  return (
    <fieldset className="activity-part">
      <legend>Bild</legend>
      <div className="activity-pictures">
        {pictures.map(({ name, src }) => (
          <Picture key={src} name={name} src={src} isChosen={draft.image === src} onChoose={onChoose} />
        ))}
      </div>
      {canUpload && (
        <div className="activity-upload">
          <p>Föräldrarna måste ha sagt ja till bilder på sina barn.</p>
          <label className="link" aria-disabled={uploading}>
            {uploading ? "Laddar upp bilden" : "Ladda upp en egen bild"}
            {/* These types make an iPhone turn its own format into jpg. */}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="visually-hidden" disabled={uploading} onChange={upload} />
          </label>
          <p role="status"><strong>{message}</strong></p>
        </div>
      )}
    </fieldset>
  )
}

interface PictureProps {
  name: string
  src: string
  isChosen: boolean
  onChoose: (src: string) => void
}

/** Has its own onChange: React puts a choice that it isn't told about back at once, before the form's onInput hears of it. */
export function Picture({ name, src, isChosen, onChoose }: PictureProps) {
  return (
    <label>
      <input type="radio" name="image" value={src} checked={isChosen} onChange={() => onChoose(src)} className="visually-hidden" />
      <span className="activity-picture">{src && <Image src={src} alt="" fill sizes="180px" />}</span>
      {name}
    </label>
  )
}

/** The activity's own page, full screen so that it gets the same size as for a visitor. */
function Preview({ draft }: { draft: Draft }) {
  const [isOpen, setOpen] = useState(false)
  /** Said when someone tries what this page can't do. */
  const [message, setMessage] = useState("")
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const close = useRef<() => void>(undefined)
  const activity = toPreview(draft)

  useEffect(() => { if (isOpen) dialog.current?.showModal() }, [isOpen])

  function show() {
    setMessage(activity ? "" : "Fyll i rätt dag och tid först. Sedan kan du se sidan.")
    if (!activity) return
    close.current = openLayer(() => {
      flushSync(() => setOpen(false))
      opener.current?.focus()
    })
    setOpen(true)
  }

  /** The map and the button can be tried, but nothing may leave the form or point to a page that doesn't exist yet. */
  function press(event: MouseEvent) {
    const pressed = (event.target as Element).closest("a, button")
    if (!pressed) return
    event.preventDefault()
    event.stopPropagation()
    if (pressed.matches(".activity-head a, .activity-link a")) window.open((pressed as HTMLAnchorElement).href, "_blank", "noopener")
    else setMessage("Det fungerar när aktiviteten är sparad.")
  }

  return (
    <div>
      <button type="button" ref={opener} className="link activity-show" onClick={show}>Visa hur sidan blir</button>
      <p role="status">{!isOpen && !activity && message}</p>
      {isOpen && activity && (
        <dialog ref={dialog} className="preview" aria-label="Så blir sidan" onClose={() => close.current?.()}>
          <div className="preview-top">
            <p role="status">{message || "Så blir sidan"}</p>
            <button type="button" className="link" onClick={() => close.current?.()}>Stäng</button>
          </div>
          <div onClickCapture={press}>
            <ActivityArticle activity={activity} path="" />
          </div>
        </dialog>
      )}
    </div>
  )
}
