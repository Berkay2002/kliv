"use client"

import { useCallback, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { flushSync } from "react-dom"
import type { AdminOverview } from "@/app/api/admin/events/route"
import { goTo } from "@/components/go-to"
import { PageHead } from "@/components/PageHead"
import { holidayPage } from "@/config/content"
import type { Activity } from "@/lib/activities"
import { sendForm, type Answer } from "@/lib/send-form"
import { ActivityForm, forgetDraft, isBusy, keptDraft, newId, SAVE_MS, storageKey, type SaveState } from "./ActivityForm"
import { Ask, isSignedOut, SignIn, type Question } from "./Ask"
import { formatWhen, isSame, toDraft, toPreview, type Draft } from "./draft"
import { followHistory, holdPage, openLayer } from "./layers"

const { upcoming } = holidayPage
const NEW = "ny"
type Listed = AdminOverview["activities"][number]
/** One day of a weekly activity. Google names each day after the series. */
const isOneOfMany = ({ id }: Activity) => /_\d{8}(T\d{6}Z)?$/.test(id)
/** After the name of the activity, or "Ändringen". */
const soFar = (state?: SaveState) =>
  state === "saving" ? "sparas nu." : state === "looking" ? "kan vara sparad. Vi tittar i listan."
  : state === "unknown" ? "kan vara sparad." : "är inte sparad än."
const people = (count: number) => (count === 1 ? "1 prenumerant" : `${count} prenumeranter`)

/** The tab remembers when a save began that nobody knows the end of, in case the page is loaded again meanwhile. */
const startKey = (activity?: Activity) => `sparas:${storageKey(activity)}`
const LOOK_AGAIN_MS = 3000

const WIDE = "(min-width: 1024px)"
function useIsWide() {
  return useSyncExternalStore(
    (changed) => {
      const query = matchMedia(WIDE)
      query.addEventListener("change", changed)
      return () => query.removeEventListener("change", changed)
    },
    () => matchMedia(WIDE).matches,
    () => false,
  )
}

/** The headline says what the administrator should deal with now. Under it are the list and the form: side by side, or one at a time on a phone. */
export function Admin() {
  const isWide = useIsWide()
  const [overview, setOverview] = useState<AdminOverview>()
  const [problem, setProblem] = useState<Answer>()
  const [open, setOpen] = useState<Activity | typeof NEW | null>(null)
  const [question, setQuestion] = useState<Question & { onClose: () => void }>()
  const [notice, setNotice] = useState<ReactNode>("")
  /** The activity that was just saved. Google tells the site about it a little later, and only then can the mail be decided. */
  const [latestSaved, setLatestSaved] = useState<{ activity: Activity; mail: "soon" | "ready" | "late" }>()
  /** The saves that have no yes yet, by the form's storage key. */
  const [saves, setSaves] = useState<Record<string, SaveState | undefined>>({})
  /** Counted up to get a fresh form. */
  const [round, setRound] = useState(0)
  const noticeLine = useRef<HTMLParagraphElement>(null)
  const latest = useRef(0)
  const closeForm = useRef<() => void>(undefined)
  const letGo = useRef<() => void>(undefined)
  /** What is open right now. An answer can come after the administrator has left the form it belongs to. */
  const shown = useRef(open)

  const load = useCallback(async () => {
    const mine = ++latest.current
    const answer = await sendForm("/api/admin/events", undefined, "GET", 20_000)
    const fresh = answer.ok ? answer.data as unknown as AdminOverview : undefined
    if (mine === latest.current) {
      setProblem(answer.ok ? undefined : answer)
      if (fresh) {
        setOverview(fresh)
        setLatestSaved((now) => (now && fresh.activities.some(({ id, pending }) => pending && id === now.activity.id) ? { ...now, mail: "ready" } : now))
      }
    }
    return fresh?.activities
  }, [])

  // Also when the administrator comes back to the tab, for example after signing in or changing the calendar itself.
  useEffect(() => {
    const whenSeen = () => { if (document.visibilityState === "visible") load() }
    whenSeen()
    document.addEventListener("visibilitychange", whenSeen)
    return () => document.removeEventListener("visibilitychange", whenSeen)
  }, [load])

  useEffect(followHistory, [])

  function mark(activity: Activity | undefined, state?: SaveState) {
    // On a wide screen the form for a new activity has no step of its own that Back could take.
    if (state === "saving" && !open) letGo.current = holdPage()
    else if (!isBusy(state)) letGo.current?.()
    if (!state || state === "missing") sessionStorage.removeItem(startKey(activity))
    setSaves((now) => ({ ...now, [storageKey(activity)]: state }))
  }

  function show(next: Activity | typeof NEW) {
    if (isBusy(saves[storageKey(next === NEW ? undefined : next)])) return
    const listPlace = scrollY
    if (!open) closeForm.current = openLayer(() => {
      const from = shown.current
      shown.current = null
      flushSync(() => setOpen(null))
      scrollTo(0, listPlace)
      document.getElementById(`rad-${!from || from === NEW ? NEW : from.id}`)?.focus({ preventScroll: true })
    })
    shown.current = next
    flushSync(() => {
      setNotice("")
      setOpen(next)
    })
    if (!isWide) scrollTo(0, 0) // The form takes the place of the list.
    goTo(document.getElementById("formular"))
  }

  /** The mail is decided. What is being written in the form beside it stays. */
  function decided(text: string) {
    load()
    flushSync(() => setNotice(text))
    goTo(noticeLine.current)
  }

  /** The form's activity is saved or removed, so the form closes. */
  function finish(text: ReactNode) {
    load()
    if (shown.current !== open) return setNotice(text)
    flushSync(() => {
      setNotice(text)
      setRound((now) => now + 1)
    })
    if (open) closeForm.current?.()
    scrollTo(0, 0) // The question about the mail is there.
    goTo(noticeLine.current)
  }

  function startSave(activity?: Activity) {
    sessionStorage.setItem(startKey(activity), String(Date.now()))
    mark(activity, "saving")
    // What happened before isn't news any more. The line stays, so that the button doesn't move under the finger.
    setNotice((now) => now && "Sparas nu.")
  }

  function answered(answer: Answer, draft: Draft, activity?: Activity) {
    if (answer.ok) saved({ ...toPreview(draft)!, id: answer.data.id as string }, !activity)
    else if (answer.status === 400) notSaved(undefined, draft, activity, "Något behöver rättas.")
    else if (isSignedOut(answer)) notSaved(undefined, draft, activity, "Du är utloggad.")
    // The server can still be at it when the connection breaks. When it has said no itself, only the calendar can be late.
    else look(draft, activity, answer.unsure ? lastMoment(activity) : Date.now() + LOOK_AGAIN_MS)
  }

  const lastMoment = (activity?: Activity) => Number(sessionStorage.getItem(startKey(activity))) + SAVE_MS

  /** A save can have worked although no yes came, or be on its way. "Not saved" is true only when it can't happen any more. */
  async function look(draft: Draft, activity: Activity | undefined, until: number) {
    const id = activity?.id ?? newId()
    mark(activity, "looking")
    for (;;) {
      const isLast = Date.now() >= until
      const list = await load()
      const found = list?.find((item) => item.id === id && (!activity || isSame(draft, toDraft(item))))
      if (found) return saved(found, !activity, true)
      if (isLast) return notSaved(list ? "missing" : "unknown", draft, activity)
      await new Promise((done) => setTimeout(done, LOOK_AGAIN_MS))
    }
  }

  function notSaved(state: SaveState | undefined, { title }: Draft, activity?: Activity, reason = "") {
    mark(activity, state)
    const what = activity ? `Ändringen av ”${activity.title}”` : title ? `”${title}”` : "Aktiviteten"
    const text = state === "unknown" ? `${what} kan vara sparad, men listan går inte att hämta.` : `${what} är inte sparad. ${reason}`
    // The form says it too, if it is still open.
    setNotice((now) => (now || shown.current !== open ? text : now))
  }

  function saved(activity: Activity, isNew: boolean, wasLost = false) {
    const before = isNew ? undefined : activity
    const typed = sessionStorage.getItem(storageKey(before))
    forgetDraft(before)
    // What was typed after the save becomes a change that waits.
    if (typed && !isSame(JSON.parse(typed), toDraft(activity))) sessionStorage.setItem(storageKey(activity), typed)
    mark(before)
    finish(
      <>
        {isNew ? "Aktiviteten" : "Ändringen"} {wasLost ? "sparades ändå." : "är sparad."}{" "}
        {/* Not Link: the browser would show the page it has kept, from before the save. */}
        <a href={`/aktivitet/${encodeURIComponent(activity.id)}`}>Se aktiviteten på webbplatsen</a>
      </>,
    )
    if (!isNew || !subscribers) return
    setLatestSaved({ activity, mail: "soon" })
    ;[5, 20, 60].forEach((seconds) => setTimeout(async () => {
      await load()
      if (seconds === 60) setLatestSaved((now) => (now?.activity.id === activity.id && now.mail === "soon" ? { ...now, mail: "late" } : now))
    }, seconds * 1000))
  }

  // After the page was loaded again in the middle of a save, and when the list can be read again.
  const lookForUnanswered = useEffectEvent(() => {
    if (question) return // It can be about throwing that text away.
    for (const activity of [undefined, ...overview!.activities]) {
      if (!sessionStorage.getItem(startKey(activity)) || isBusy(saves[storageKey(activity)])) continue
      // A change without a draft is in the list already.
      const draft = keptDraft(activity) ?? (activity && toDraft(activity))
      if (draft) look(draft, activity, lastMoment(activity))
    }
  })
  useEffect(() => { if (overview) lookForUnanswered() }, [overview])

  function ask(next: Question) {
    setNotice("")
    let isOpen = true
    let isWorking = false
    let hasFailed = false
    const close = openLayer(() => {
      isOpen = false
      flushSync(() => setQuestion(undefined))
      if (isWorking) setNotice(next.busy)
      else if (hasFailed) load()
    })
    setQuestion({
      ...next,
      onClose: close,
      run: async () => {
        isWorking = true
        const answer = await next.run()
        isWorking = false
        hasFailed = !answer.ok
        // Nobody sees the question any more, so the page says how it went.
        if (hasFailed && !isOpen) {
          setNotice(answer.message)
          load()
        }
        return answer
      },
      onDone: (answer) => {
        close()
        next.onDone(answer)
      },
    })
  }

  const decide = (id: string, send: boolean) => () => sendForm("/api/admin/notify", { id, send }, "POST", 65_000)

  const askToSend = ({ id, title, mailed }: Listed, total: number) => {
    const texts = (mailed: number, total: number) => ({
      title: !mailed ? `Skicka mejl till ${people(total)}?` : total - mailed === 1 ? "Skicka mejlet till den som är kvar?" : `Skicka mejlet till de ${total - mailed} som är kvar?`,
      text: `Mejlet handlar om ”${title}”. ${mailed ? `${mailed} av ${people(total)} har redan fått det.` : "Du kan inte ångra dig sedan."}`,
    })
    ask({
      ...texts(mailed, total),
      button: "Skicka mejl",
      busy: "Mejlen skickas. Det kan ta en minut. Låt sidan vara öppen.",
      run: async () => {
        const answer = await decide(id, true)()
        // The question itself must also say how many are left.
        const now = answer.data as { mailed?: number; total: number }
        if (!answer.ok && now.mailed) setQuestion((open) => open && { ...open, ...texts(now.mailed!, now.total) })
        return answer.status ? answer : { ...answer, message: "Vi vet inte om alla fick mejlet. Försök igen om en stund. Ingen får samma mejl två gånger." }
      },
      onDone: ({ data }) => {
        const { sent, total } = data as { sent: number; total: number }
        decided(sent === total ? `Klart. ${people(total)} fick mejlet.` : `Klart. ${sent} till fick mejlet. Nu har alla ${total} fått det.`)
      },
    })
  }

  const askToSkip = ({ id, title, mailed }: Listed, total: number) => ask({
    title: mailed ? "Ska inga fler få mejlet?" : "Ska ingen få mejl?",
    text: `${mailed ? `${mailed} av ${people(total)} har redan fått mejlet om ”${title}”.` : `”${title}” syns ändå på webbplatsen.`} Du kan inte ångra dig sedan.`,
    button: mailed ? "Skicka inte fler" : "Skicka inte",
    busy: "Sparar.",
    run: decide(id, false),
    onDone: () => decided(mailed ? "Klart. Inga fler mejl skickas." : "Klart. Inget mejl skickas."),
  })

  const askToRemove = (activity: Activity) => ask({
    title: `Ta bort ”${activity.title}”?`,
    text: `Det gäller ${formatWhen(activity)}. ${isOneOfMany(activity) ? "Bara den här dagen tas bort från kalendern." : "Aktiviteten tas bort från kalendern."}`,
    button: "Ta bort",
    busy: "Tar bort aktiviteten.",
    run: () => sendForm(`/api/admin/events?id=${encodeURIComponent(activity.id)}`, undefined, "DELETE", 20_000),
    onDone: () => {
      forgetDraft(activity)
      setLatestSaved((now) => (now?.activity.id === activity.id ? undefined : now))
      finish(`”${activity.title}” är borttagen.`)
    },
  })

  const askToRestart = (activity?: Activity) => ask({
    title: "Vill du börja om?",
    text: `Det du har ${activity ? "ändrat" : "skrivit"} försvinner. Du kan inte ångra dig sedan.`,
    button: "Börja om",
    busy: "Börjar om.",
    run: async () => ({ ok: true, status: 200, message: "", errors: {}, data: {} }),
    onDone: () => {
      forgetDraft(activity)
      mark(activity)
      flushSync(() => setRound((now) => now + 1))
      document.querySelector<HTMLElement>(".activity-form [name=title]")?.focus()
    },
  })

  const { activities = [], subscribers = null } = overview ?? {}
  const waiting = subscribers ? activities.filter(({ pending, mailed }) => pending && mailed < subscribers) : []
  // Its question stands in its place from the start, so that nothing moves under a finger when it can be answered.
  if (latestSaved && latestSaved.mail !== "ready") {
    waiting.push(activities.find(({ id }) => id === latestSaved.activity.id) ?? { ...latestSaved.activity, pending: false, mailed: 0 })
    waiting.sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
  }
  const [first] = waiting
  const isFormShown = overview && (open || isWide)
  const isListShown = isWide || !open
  const activity = open && open !== NEW ? open : undefined
  const FormTitle = isWide ? "h2" : "h1"
  // Not while its form is on the screen.
  const unsaved = isFormShown && !activity ? undefined : overview && keptDraft()
  const newSave = saves[storageKey()]

  return (
    <>
      <p ref={noticeLine} role="status" tabIndex={-1} className="admin-notice">{notice}</p>

      {isListShown && (
        <Head {...{ overview, problem, first, more: waiting.length - 1, load }} mail={first && first.id === latestSaved?.activity.id ? latestSaved.mail : undefined}
          onSend={() => askToSend(first, subscribers!)} onSkip={() => askToSkip(first, subscribers!)} />
      )}

      {overview && (
        <div className="admin-work">
          {isListShown && (
            <section className="admin-list" aria-labelledby={first ? "lista" : undefined} aria-label={first ? undefined : upcoming.title}>
              {first && <h2 id="lista" className="type-medium">{upcoming.title}</h2>}
              {problem && (
                <div className="admin-old">
                  <p><strong>Listan kan vara gammal.</strong> {problem.message}</p>
                  {isSignedOut(problem) ? <SignIn then="Kom sedan tillbaka hit." /> : <button type="button" className="link" onClick={load}>Försök igen</button>}
                </div>
              )}
              {unsaved && (
                <p className="admin-unsaved">
                  <strong>{unsaved.title ? `”${unsaved.title}”` : "Aktiviteten"} {soFar(newSave)}</strong>{" "}
                  {!isBusy(newSave) && <button type="button" className="link" onClick={() => show(NEW)}>Fortsätt skriva</button>}
                </p>
              )}
              {!isWide && (
                <button type="button" id={`rad-${NEW}`} className="btn btn-black" aria-disabled={isBusy(newSave)} onClick={() => show(NEW)}><span>Ny aktivitet</span></button>
              )}
              {activities.length === 0 && <p>{upcoming.emptyTitle}</p>}
              <ul>
                {activities.map((item) => (
                  <li key={item.id}>
                    <button type="button" id={`rad-${item.id}`} className="admin-row" aria-current={activity?.id === item.id || undefined} aria-disabled={isBusy(saves[storageKey(item)])} onClick={() => show(item)}>
                      <span className="admin-row-title">{item.title}</span>
                      <span>{formatWhen(item)}</span>
                      <span className="admin-row-place">{item.location || "Ingen plats"}</span>
                      {activity?.id !== item.id && (isBusy(saves[storageKey(item)]) || keptDraft(item)) && (
                        <span><strong>Ändringen {soFar(saves[storageKey(item)])}</strong> {!isBusy(saves[storageKey(item)]) && <u>Fortsätt skriva</u>}</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {isFormShown && (
            <section className="admin-form" aria-labelledby="formular">
              {!isWide && <button type="button" className="link" onClick={() => closeForm.current?.()}>Tillbaka till listan</button>}
              <div className="admin-form-top">
                <FormTitle id="formular" tabIndex={-1} className={isWide ? "type-medium" : "type-large"}>{activity ? "Ändra aktivitet" : "Ny aktivitet"}</FormTitle>
                {isWide && activity && <button type="button" className="link" aria-disabled={isBusy(newSave)} onClick={() => show(NEW)}>Ny aktivitet</button>}
              </div>
              {activity && isOneOfMany(activity) && <p>Aktiviteten finns flera dagar. Du ändrar bara den här dagen.</p>}
              <ActivityForm key={`${activity?.id ?? NEW}-${round}`} activity={activity} save={saves[storageKey(activity)]}
                onSave={() => startSave(activity)} onAnswer={(answer, sent) => answered(answer, sent, activity)} onRestart={() => askToRestart(activity)} />
              {activity && !isBusy(saves[storageKey(activity)]) && <button type="button" className="link" onClick={() => askToRemove(activity)}>Ta bort aktiviteten</button>}
            </section>
          )}
        </div>
      )}

      {question && <Ask {...question} />}
    </>
  )
}

interface HeadProps {
  overview?: AdminOverview
  problem?: Answer
  /** The first activity that waits for a decision, and how many wait after it. */
  first?: Listed
  more: number
  /** Whether the question can be answered yet, when the activity was saved just now. */
  mail?: "soon" | "ready" | "late"
  load: () => void
  onSend: () => void
  onSkip: () => void
}

function Head({ overview, problem, first, more, mail, load, onSend, onSkip }: HeadProps) {
  if (!overview) {
    if (!problem) return <PageHead title="Hämtar aktiviteterna" />
    if (isSignedOut(problem)) return <PageHead title="Du är utloggad"><p><a className="admin-signin" href="/admin">Logga in igen</a></p></PageHead>
    return (
      <PageHead title="Aktiviteterna kan inte visas" text={problem.message}>
        <button type="button" className="btn btn-black" onClick={load}><span>Försök igen</span></button>
      </PageHead>
    )
  }

  const { subscribers } = overview
  const isTooEarly = mail && mail !== "ready"
  if (!first || !subscribers) {
    return (
      <PageHead
        title={upcoming.title}
        text={
          subscribers === null ? "Vi kan inte läsa prenumeranterna just nu. Du kan lägga in aktiviteter ändå."
          : subscribers === 0 ? "Ingen prenumererar på mejl än."
          : `${people(subscribers)} kan få mejl om nya aktiviteter.`
        }
      />
    )
  }
  return (
    <PageHead title={first.mailed ? `${first.mailed} av ${people(subscribers)} har fått mejlet. Ska resten få det?` : `Ny aktivitet. Ska ${people(subscribers)} få ett mejl?`}>
      <div className="admin-first">
        <p className="type-medium">{first.title}</p>
        <p>{formatWhen(first)}</p>
        <p>{first.location}</p>
      </div>
      <div className="admin-actions">
        <button type="button" className="btn btn-black" aria-disabled={isTooEarly} onClick={isTooEarly ? undefined : onSend}><span>{first.mailed ? "Skicka till resten" : "Skicka mejl"}</span></button>
        <button type="button" className="btn btn-line" aria-disabled={isTooEarly} onClick={isTooEarly ? undefined : onSkip}><span>{first.mailed ? "Skicka inte fler" : "Skicka inte"}</span></button>
      </div>
      {mail && <p role="status" className="type-small">{mail === "ready" ? "Nu kan du svara." : mail === "soon" ? "Du kan svara om en liten stund." : "Det dröjer. Ladda om sidan senare."}</p>}
      {more > 0 && <p className="type-small">{more === 1 ? "En aktivitet till väntar" : `${more} aktiviteter till väntar`} på svar efter den här.</p>}
    </PageHead>
  )
}
