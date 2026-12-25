import { createHmac, randomBytes } from 'node:crypto'
import { Client } from 'pg'
import { seriesId, type CalendarEvent } from './google'

/** The database can accept a connection and then never answer, so each piece of work has a hard limit. */
const DEADLINE_MS = 4000

type Ask = <Row = unknown>(sql: string, values?: unknown[]) => Promise<Row[]>

/**
 * A new connection for each piece of work, because one that is kept can die while the server sleeps. Neon's pooler makes them cheap.
 * Throws when the database is not configured or does not answer in time. Callers turn that into a clear message.
 */
async function withDatabase<T>(work: (ask: Ask) => Promise<T>): Promise<T> {
  let client: Client | undefined
  let timer: NodeJS.Timeout | undefined
  const deadline = new Promise<never>((_, reject) => { timer = setTimeout(() => reject({ code: 'no answer in time' }), DEADLINE_MS) })
  const run = async () => {
    if (!process.env.DATABASE_URL) throw { code: 'DATABASE_URL is not configured' }
    // Without its own limit, a connection that hangs while it opens is never closed.
    client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: DEADLINE_MS })
    client.on('error', () => {}) // The query fails too, and tells.
    await client.connect()
    return work(async <Row>(sql: string, values?: unknown[]) => (await client!.query(sql, values)).rows as Row[])
  }

  try {
    return await Promise.race([run(), deadline])
  } catch (error) {
    // What the database says can repeat an address or its own password, so only the kind of error goes on.
    const { code, name } = error as { code?: string; name?: string }
    const safe = new Error(`Database: ${code ?? name}`)
    console.error(safe.message) // Many callers go on without the database and say nothing.
    throw safe
  } finally {
    clearTimeout(timer)
    void client?.end().catch(() => {})
  }
}

const newToken = () => randomBytes(24).toString('base64url')

/** Gives the token for the unsubscribe link when the address is new, and null when it was there already. */
export async function addSubscriber(email: string): Promise<string | null> {
  const [added] = await withDatabase(ask =>
    ask<{ token: string }>('insert into subscribers (email, token) values ($1, $2) on conflict (email) do nothing returning token', [email, newToken()]))
  return added?.token ?? null
}

/** Sets a mark that ends by itself. False when it is there already and hasn't ended. */
async function setMark(ask: Ask, name: string, value: string, seconds: number): Promise<boolean> {
  const now = Date.now()
  const set = await ask(
    `insert into marks (name, value, ends_at) values ($1, $2, $3)
     on conflict (name) do update set value = excluded.value, ends_at = excluded.ends_at where marks.ends_at <= $4 returning name`,
    [name, value, now + seconds * 1000, now])
  return set.length > 0
}
const removeMark = (ask: Ask, name: string) => ask('delete from marks where name = $1', [name])

/** Postgres keeps marks that have ended until someone removes them. The nightly job does that too, as the privacy policy promises. */
const removeOldMarks = (ask: Ask) => ask('delete from marks where ends_at <= $1', [Date.now()])
export const forgetOldMarks = () => withDatabase(removeOldMarks)

const HOUR = 3600

/** Counts one more, and gives the number since the first one. The count ends by itself `seconds` after that. */
async function countOne(name: string, seconds: number): Promise<number> {
  const [{ value }] = await withDatabase(async ask => {
    await removeOldMarks(ask)
    return ask<{ value: string }>(
      `insert into marks (name, value, ends_at) values ($1, '1', $2)
       on conflict (name) do update set value = (marks.value::int + 1)::text returning value`,
      [name, Date.now() + seconds * 1000])
  })
  return Number(value)
}

const WELCOMES_PER_HOUR = 30
/** Gmail stops at 500 mails a day. The rest is for the forms to the club and the mails about activities. */
const WELCOMES_PER_DAY = 100

/** Stops the form from being used to flood strangers with mail, or to use up what the mail server allows in a day. */
export async function mayWelcome(): Promise<boolean> {
  return (await countOne('welcomes:hour', HOUR)) <= WELCOMES_PER_HOUR && (await countOne('welcomes:day', 24 * HOUR)) <= WELCOMES_PER_DAY
}

/** For one network. A family or a school shares one, so this is far above what people do, and still far below Gmail's 500 a day. */
const FORMS_PER_HOUR = { contact: 10, signup: 20 }

/** A code that only this server can make, for what must be recognised but never read. */
const code = (text: string) =>
  createHmac('sha256', `${process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY}${process.env.DATABASE_URL}`).update(text).digest('base64url')

/** False when so many forms come from one network that it must be a robot. */
export async function maySend(form: keyof typeof FORMS_PER_HOUR, request: Request): Promise<boolean> {
  // Vercel writes this header itself and drops what the visitor put there: vercel.com/docs/headers/request-headers.
  const address = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
  if (!address) return true
  // With IPv6 one visitor has endless addresses, which all begin with the same four groups.
  const network = address.split(':').slice(0, 4).join(':')
  return (await countOne(`form:${form}:${code(network)}`, HOUR)) <= FORMS_PER_HOUR[form]
}

/** For how long the same form counts as the same message. */
const SAME_FORM_SECONDS = 10 * 60
const sameForm = (form: string) => `same:${code(form.toLowerCase())}`

/**
 * Two forms with the same text are one message: the visitor pressed again because no answer came. `mine` goes to the first,
 * who sends the mail and then calls endForm(). The next ones hear that it is being sent, or how it went.
 */
export async function startForm(form: string): Promise<'mine' | 'sending' | 'sent' | 'unknown'> {
  const [isFirst, state] = await withDatabase(async ask => {
    if (await setMark(ask, sameForm(form), 'sending', SAME_FORM_SECONDS)) return [true]
    const [mark] = await ask<{ value: string }>('select value from marks where name = $1', [sameForm(form)])
    return [false, mark?.value]
  })
  return isFirst ? 'mine' : state === 'sent' || state === 'unknown' ? state : 'sending'
}

/** Only when the club surely has no mail does the mark go away, so that the next try is sent. */
export async function endForm(form: string, result: 'sent' | 'unknown' | 'refused' | 'failed'): Promise<void> {
  await withDatabase(ask => result === 'sent' || result === 'unknown'
    // The mark is missing when the database didn't answer at the start.
    ? ask('insert into marks (name, value, ends_at) values ($1, $2, $3) on conflict (name) do update set value = excluded.value, ends_at = excluded.ends_at', [sameForm(form), result, Date.now() + SAME_FORM_SECONDS * 1000])
    : removeMark(ask, sameForm(form)))
}

export async function countSubscribers(): Promise<number> {
  const [{ count }] = await withDatabase(ask => ask<{ count: string }>('select count(*) from subscribers'))
  return Number(count)
}

/** Every subscriber with the token for their unsubscribe link. */
export async function getSubscribers(): Promise<{ email: string; token: string }[]> {
  return withDatabase(ask => ask('select email, token from subscribers'))
}

/** Removes the person who owns the token, and what they were mailed. False when nobody does, for example because they already left. */
export async function unsubscribe(token: string): Promise<boolean> {
  const gone = await withDatabase(ask =>
    ask('with mails as (delete from mailed where token = $1) delete from subscribers where token = $1 returning token', [token]))
  return gone.length > 0
}

/** Remembers new events. A weekly series counts once, and one that is known stays as it is. */
export async function addPendingEvents(events: Pick<CalendarEvent, 'id' | 'summary'>[]): Promise<void> {
  const names = new Map<string, string>()
  for (const { id, summary = 'Aktivitet' } of events) if (!names.has(seriesId(id))) names.set(seriesId(id), summary)
  if (names.size === 0) return
  await withDatabase(ask =>
    ask('insert into events (series, name) select * from unnest($1::text[], $2::text[]) order by 1 on conflict (series) do nothing', [[...names.keys()], [...names.values()]]))
}

/** Longer than the function that sends may run. */
const SENDING_SECONDS = 90
/** Exists while the club gets the mail about new events. */
const TELLING = 'telling'
/** Exists while the mails about an event are being sent. */
const sending = (id: string) => `sending:${seriesId(id)}`

/**
 * Gives `tell` the names of the events that the club hasn't heard about, to one caller at a time. They stay until it says
 * that the mail was sent, so the next call from Google tries again.
 */
export async function tellAboutNew(tell: (names: string[]) => Promise<boolean>): Promise<void> {
  const findUntold = (ask: Ask) => ask<{ series: string; name: string }>('select series, name from events where not told')
  const mayTell = () => withDatabase(async ask => (await findUntold(ask)).length > 0 && setMark(ask, TELLING, '', SENDING_SECONDS))
  let told = true
  // Looks again afterwards: more events can have come while the mail was on its way.
  while (told && (await mayTell())) {
    try {
      const untold = await withDatabase(findUntold)
      if (untold.length === 0) continue // Someone else was just done with them.
      told = await tell(untold.map(({ name }) => name))
      if (told) await withDatabase(ask => ask('update events set told = true where series = any($1)', [untold.map(({ series }) => series)]))
    } finally {
      await withDatabase(ask => removeMark(ask, TELLING)).catch(() => {}) // The mark also ends by itself.
    }
  }
}

/**
 * The events that wait, and how many of those who subscribe now already have the mail about each. For a series the key is
 * the id of the series: use seriesId().
 */
export async function getPending(): Promise<Map<string, number>> {
  const waiting = await withDatabase(ask => ask<{ series: string; count: string }>(
    `select series, count(subscribers.token) from events left join mailed using (series) left join subscribers using (token)
     where not decided group by series`))
  return new Map(waiting.map(({ series, count }) => [series, Number(count)]))
}

/** Closes an event for good, so that it is never mailed twice. False when it was not waiting. */
export async function decideEvent(id: string): Promise<boolean> {
  const decided = await withDatabase(ask => ask(
    `with mails as (delete from mailed where series = $1)
     update events set decided = true, told = true where series = $1 and not decided returning series`, [seriesId(id)]))
  return decided.length > 0
}

/**
 * Only one caller at a time may mail about an event, so a double click never sends two mails. The event keeps
 * waiting until decideEvent(), so nothing is lost if the server stops half-way.
 */
export async function startSending(id: string): Promise<boolean> {
  return withDatabase(async ask => {
    if (!(await setMark(ask, sending(id), '', SENDING_SECONDS))) return false
    if ((await ask('select series from events where series = $1 and not decided', [seriesId(id)])).length > 0) return true
    await removeMark(ask, sending(id))
    return false
  })
}

export async function stopSending(id: string): Promise<void> {
  await withDatabase(ask => removeMark(ask, sending(id)))
}

/** The tokens, not addresses, of those who already have the mail about an event. */
export async function getMailed(id: string): Promise<Set<string>> {
  const mailed = await withDatabase(ask => ask<{ token: string }>('select token from mailed where series = $1', [seriesId(id)]))
  return new Set(mailed.map(({ token }) => token))
}

export async function addMailed(id: string, tokens: string[]): Promise<void> {
  if (tokens.length === 0) return
  await withDatabase(ask =>
    ask('insert into mailed (series, token) select $1, unnest($2::text[]) on conflict do nothing', [seriesId(id), tokens]))
}
