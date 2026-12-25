"use client"

import Image from "next/image"
import { use, useEffect, useRef, useState, type ChangeEvent, type MouseEvent, type SyntheticEvent } from "react"
import { flushSync } from "react-dom"
import { ActivityArticle } from "@/app/aktivitet/[id]/ActivityArticle"
import { Field } from "@/components/Field"
import { Form, FormErrors } from "@/components/Form"
import { adminPage } from "@/config/content"
import type { Activity } from "@/lib/activities"
import type { Answer } from "@/lib/send-form"
import { isSignedOut, SignIn } from "./Ask"
import { emptyDraft, formatWhen, fromDraft, isSame, toDraft, toPreview, type Draft } from "./draft"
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

/** For a new activity, and for a change. */
const listTexts = {
  looking: ["Vänta lite. Vi tittar om aktiviteten sparades ändå.", "Vänta lite. Vi tittar om ändringen sparades ändå."],
  missing: ["Aktiviteten finns inte i listan. Du kan spara igen.", "Ändringen syns inte i listan. Du kan spara igen."],
  unknown: ["Aktiviteten kan vara sparad, men listan går inte att hämta. Titta i listan innan du sparar igen.", "Listan går inte att hämta. Spara igen om en stund."],
}

const showOnScreen = (element: HTMLElement | null) => element?.scrollIntoView({ block: "nearest" })

interface ActivityFormProps {
  /** Leave out for a new one. */
  activity?: Activity
  /** `wasLost`: no yes came, but the activity is in the list. */
  onSaved: (saved: Activity, wasLost: boolean) => void
  /** Fetches the list again and gives it, or nothing when that fails. */
  loadList: () => Promise<Activity[] | undefined>
  /** Wants to throw away what is written. The parent asks first, and then shows a fresh form. */
  onRestart: () => void
}

/** What is typed is also kept in the tab's own storage: a phone can throw the page away while someone signs in elsewhere. */
export function ActivityForm({ activity, onSaved, loadList, onRestart }: ActivityFormProps) {
  const key = storageKey(activity)
  const [{ initial, isRestored }] = useState(() => {
    const kept = keptDraft(activity)
    return { initial: kept ?? savedDraft(activity), isRestored: Boolean(kept) }
  })
  const [draft, setDraft] = useState(initial)
  const [failed, setFailed] = useState<Answer>()
  const [uploading, setUploading] = useState(false)
  /** What the list says after a save without a yes: we are looking, it isn't there, or the list can't be read. */
  const [inList, setInList] = useState<"looking" | "missing" | "unknown">()

  useEffect(() => {
    if (draft !== initial) sessionStorage.setItem(key, JSON.stringify(draft))
  }, [draft, initial, key])

  const read = (data: FormData) => ({ ...emptyDraft, allDay: "", ...Object.fromEntries(data) }) as Draft
  function saved(item: Activity, wasLost: boolean) {
    const typed = sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    // What was typed after the save becomes a change that waits.
    if (typed && !isSame(JSON.parse(typed), toDraft(item))) sessionStorage.setItem(storageKey(item), typed)
    onSaved(item, wasLost)
  }

  /** A save can have worked although no yes came. Then a second save would give two of the same. */
  async function lookInList(answer: Answer) {
    setFailed(answer)
    if ([400, 401, 403].includes(answer.status)) return setInList(undefined)
    setInList("looking")
    // Twice, because the calendar can still be busy with it the first time.
    for (const wait of [0, 5000]) {
      await new Promise((done) => setTimeout(done, wait))
      const list = await loadList()
      if (!list) return setInList("unknown")
      const found = list.find((item) => (!activity || item.id === activity.id) && isSame(draft, toDraft(item)))
      if (found) return saved(found, true)
    }
    setInList("missing")
  }

  /** What the main button does before it can save. */
  function holdBack(event: SyntheticEvent) {
    const mustLook = !activity && inList === "unknown"
    if (!uploading && inList !== "looking" && !mustLook) return
    event.preventDefault()
    event.stopPropagation()
    if (mustLook) lookInList(failed!)
  }

  const button = uploading ? "Laddar upp bilden" : inList === "looking" ? "Tittar i listan"
    : !activity && inList === "unknown" ? "Titta i listan" : activity ? "Spara ändringen" : "Spara aktiviteten"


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
          Här är det du skrev förut. <button type="button" className="link" onClick={onRestart}>Börja om</button>
        </p>
      )}
      <Form
        action="/api/admin/events"
        method={activity ? "PUT" : "POST"}
        button={button}
        values={(data) => ({ id: activity?.id, ...fromDraft(read(data)) })}
        timeout={20_000}
        onDone={({ data }) => saved({ ...toPreview(draft)!, id: data.id as string }, false)}
        onFail={lookInList}
      >
        <Field name="title" label="Namn" required defaultValue={initial.title} autoComplete="off" />
        <When draft={draft} initial={initial} />
        {/* An address is wider than a phone, so the field can grow. A new line in it counts as a space. */}
        <Field as="textarea" rows={2} name="location" label="Plats" required defaultValue={initial.location} autoComplete="off" />
        <fieldset className="activity-part">
          <legend>Ålder, pris och anmälan</legend>
          <p>Det du lämnar tomt visas inte på sidan.</p>
          <Field name="age" label="Ålder" hint="Till exempel 7–12 eller alla barn" defaultValue={initial.age} autoComplete="off" />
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
        {inList && <p key={inList} ref={showOnScreen} className="activity-in-list">{listTexts[inList][activity ? 1 : 0]}</p>}
      </div>
    </div>
  )
}

function When({ draft, initial }: { draft: Draft; initial: Draft }) {
  const errors = use(FormErrors)
  const preview = toPreview(draft)
  const allDay = draft.allDay !== ""
  // The API has one message for a day and its time. It belongs to the one that is missing or wrong.
  const startAtTime = !allDay && draft.start && !draft.startTime
  const endAtTime = !allDay && !(draft.end && draft.endTime)

  return (
    <fieldset className="activity-part form-when">
      <legend>När</legend>
      <label className="activity-check">
        <input type="checkbox" name="allDay" defaultChecked={initial.allDay !== ""} />
        Bara dag, ingen tid
      </label>
      <Field name="start" label="Första dag" type="date" required defaultValue={initial.start} error={startAtTime ? "" : errors.start} />
      <Field name="end" label="Sista dag" type="date" min={draft.start} defaultValue={initial.end} error={endAtTime ? "" : errors.end} />
      <div hidden={allDay}><Field name="startTime" label="Börjar" type="time" required defaultValue={initial.startTime} error={startAtTime ? errors.start : ""} /></div>
      <div hidden={allDay}><Field name="endTime" label="Slutar" type="time" defaultValue={initial.endTime} error={endAtTime ? errors.end : ""} /></div>
      <p className="activity-reads">{preview && <>Besökarna ser: <strong>{formatWhen(preview)}</strong></>}</p>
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
  const activity = toPreview(draft)

  // A step of its own in the history, so that the phone's back button closes the preview and not the form under it.
  useEffect(() => {
    if (!isOpen) return
    dialog.current?.showModal()
    const back = () => {
      flushSync(() => setOpen(false))
      opener.current?.focus()
    }
    addEventListener("popstate", back)
    return () => removeEventListener("popstate", back)
  }, [isOpen])

  function show() {
    setMessage(activity ? "" : "Fyll i rätt dag och tid först. Sedan kan du se sidan.")
    if (!activity) return
    history.pushState({ form: history.state?.form }, "")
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
        <dialog ref={dialog} className="preview" aria-label="Så blir sidan" onClose={() => history.back()}>
          <div className="preview-top">
            <p role="status">{message || "Så blir sidan"}</p>
            <button type="button" className="link" onClick={() => dialog.current?.close()}>Stäng</button>
          </div>
          <div onClickCapture={press}>
            <ActivityArticle activity={activity} path="" />
          </div>
        </dialog>
      )}
    </div>
  )
}
