import { createHmac, randomBytes } from 'node:crypto'
import { createClient } from 'redis'
import { seriesId, type CalendarEvent } from './google'

type Redis = ReturnType<typeof newClient>
const newClient = () =>
  createClient({
    url: process.env.REDIS_URL,
    // One attempt per request. The next request tries again.
    socket: { connectTimeout: 3000, reconnectStrategy: false },
    disableOfflineQueue: true,
  })

let sharedClient: Redis | undefined

function getClient() {
  if (!process.env.REDIS_URL) throw new Error('REDIS_URL is not configured')
  if (sharedClient) return sharedClient
  try {
    sharedClient = newClient()
  } catch {
    // The original error holds the whole address with its password, and would end up in the log.
    throw new Error('REDIS_URL is not an address that starts with redis:// or rediss://')
  }
  sharedClient.on('error', err => console.error('Redis client error:', err instanceof Error ? err.name : 'unknown'))
  return sharedClient
}

/** Redis can accept a connection and then never answer, so each piece of work has a hard limit. */
const REDIS_DEADLINE_MS = 4000

let connecting: Promise<unknown> | null = null

/** Throws when Redis is not configured or does not answer in time. Callers turn that into a clear message. */
async function withRedis<T>(work: (redis: Redis) => Promise<T>): Promise<T> {
  const client = getClient()
  let timer: NodeJS.Timeout | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      connecting = null
      if (client.isOpen) client.destroy()
      reject(new Error('Redis did not answer in time'))
    }, REDIS_DEADLINE_MS)
  })
  const run = async () => {
    if (!client.isReady) {
      connecting ??= client.connect().finally(() => { connecting = null })
      await connecting
    }
    return work(client)
  }

  try {
    // What Redis says can repeat an address that was sent to it, and end up in the log, so only its first word goes on.
    const answer = run().catch(({ code, name, message }) => { throw new Error(`Redis: ${code ?? /^[A-Z]{3,}/.exec(message) ?? name}`) })
    return await Promise.race([answer, deadline])
  } finally {
    clearTimeout(timer)
  }
}

/** Set of addresses. */
const SUBSCRIBERS = 'email_subscribers'
/** Hash from address to the random token in that person's unsubscribe links. */
const TOKENS = 'subscriber_tokens'
/** Hash from token to address, the other way round, so that one person is found without reading everyone. */
const OWNERS = 'token_owners'
/** Hash whose keys are the calendar events (or weekly series) that wait for the administrator's decision about a mail. */
const PENDING = 'pending_events'
/** Set of events that have been decided, so that one activity is never mailed twice. */
const DECIDED = 'decided_events'
/** Hash from event to name, for new events that the club hasn't had a mail about. */
const UNTOLD = 'untold_events'
/** Exists while that mail is being sent. */
const TELLING = 'telling_club'
/** Exists while the mails about an event are being sent. Longer than the function may run. */
const sendingKey = (id: string) => `sending:${seriesId(id)}`
const SENDING_SECONDS = 90
/** Set of the tokens, not addresses, of those who already have the mail about an event. Kept until the event is decided. */
const mailedKey = (id: string) => `mailed:${seriesId(id)}`
const MAILED_SECONDS = 730 * 24 * 60 * 60 // As far ahead as the calendar is read.

const newToken = () => randomBytes(24).toString('base64url')

/** Gives the token for the unsubscribe link when the address is new, and null when it was there already. */
export async function addSubscriber(email: string): Promise<string | null> {
  return withRedis(async redis => {
    // All or nothing, and an address that already has a token keeps it.
    const [added, isNew, token] = await redis.multi().sAdd(SUBSCRIBERS, email).hSetNX(TOKENS, email, newToken()).hGet(TOKENS, email).execTyped()
    if (isNew && token) await redis.hSet(OWNERS, token, email)
    return added > 0 ? token : null
  })
}

const HOUR = 3600

/** Counts one more, and gives the number since the first one. The count ends by itself `seconds` after that. */
async function countOne(key: string, seconds: number): Promise<number> {
  const [, count] = await withRedis(redis =>
    redis.multi().set(key, '0', { condition: 'NX', expiration: { type: 'EX', value: seconds } }).incr(key).execTyped())
  return count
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
  createHmac('sha256', `${process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY}${process.env.REDIS_URL}`).update(text).digest('base64url')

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
const sameFormKey = (form: string) => `same:${code(form.toLowerCase())}`

/**
 * Two forms with the same text are one message: the visitor pressed again because no answer came. `mine` goes to the first,
 * who sends the mail and then calls endForm(). The next ones hear that it is being sent, or how it went.
 */
export async function startForm(form: string): Promise<'mine' | 'sending' | 'sent' | 'unknown'> {
  const [isFirst, state] = await withRedis(redis =>
    redis.multi().set(sameFormKey(form), 'sending', { condition: 'NX', expiration: { type: 'EX', value: SAME_FORM_SECONDS } }).get(sameFormKey(form)).execTyped())
  return isFirst ? 'mine' : state === 'sent' || state === 'unknown' ? state : 'sending'
}

/** Only when the club surely has no mail does the mark go away, so that the next try is sent. */
export async function endForm(form: string, result: 'sent' | 'unknown' | 'refused' | 'failed'): Promise<void> {
  await withRedis<unknown>(redis => result === 'sent' || result === 'unknown'
    ? redis.set(sameFormKey(form), result, { expiration: { type: 'EX', value: SAME_FORM_SECONDS } })
    : redis.del(sameFormKey(form)))
}

export async function countSubscribers(): Promise<number> {
  return withRedis(redis => redis.sCard(SUBSCRIBERS))
}

/** Every subscriber with the token for their unsubscribe link. The oldest subscribers may not have one yet. */
export async function getSubscribers(): Promise<{ email: string; token: string }[]> {
  return withRedis(async redis => {
    const [emails, known] = await Promise.all([redis.sMembers(SUBSCRIBERS), redis.hGetAll(TOKENS)])
    const missing = emails.filter(email => !known[email])
    // Someone else may make the same token right now: only the first one counts, so read them again.
    await Promise.all(missing.map(email => redis.hSetNX(TOKENS, email, newToken())))
    const tokens = missing.length > 0 ? await redis.hGetAll(TOKENS) : known
    return emails.map(email => ({ email, token: tokens[email] }))
  })
}

/** Fills in the owners of tokens that lack one: from before OWNERS, and if the server stopped between two steps. */
async function findOwners(redis: Redis) {
  const owners = Object.entries(await redis.hGetAll(TOKENS)).map(([email, token]) => [token, email] as const)
  if (owners.length > 0) await redis.hSet(OWNERS, Object.fromEntries(owners))
  // Whoever left in the meantime must not come back.
  const still = await redis.hGetAll(TOKENS)
  const gone = owners.filter(([, email]) => !still[email]).map(([token]) => token)
  if (gone.length > 0) await redis.hDel(OWNERS, gone)
}
let findingOwners: Promise<void> | null = null

/** Removes the person who owns the token. False when nobody does, for example because they already left. */
export async function unsubscribe(token: string): Promise<boolean> {
  return withRedis(async redis => {
    let owner = await redis.hGet(OWNERS, token)
    if (!owner && (await redis.hLen(OWNERS)) < (await redis.hLen(TOKENS))) {
      await (findingOwners ??= findOwners(redis).finally(() => { findingOwners = null }))
      owner = await redis.hGet(OWNERS, token)
    }
    if (!owner) return false
    await redis.multi().sRem(SUBSCRIBERS, owner).hDel(TOKENS, owner).hDel(OWNERS, token).exec()
    return true
  })
}

/** Remembers new events. A weekly series counts once. */
export async function addPendingEvents(events: Pick<CalendarEvent, 'id' | 'summary'>[]): Promise<void> {
  // Once per series: a weekly activity has a hundred dates, and a question to Redis for each one would take too long.
  const waiting = new Map<string, string>()
  for (const { id, summary = 'Aktivitet' } of events) if (!waiting.has(seriesId(id))) waiting.set(seriesId(id), summary)
  await withRedis(async redis => {
    for (const [series, summary] of waiting) {
      if ((await redis.hExists(PENDING, series)) || (await redis.sIsMember(DECIDED, series))) continue
      await redis.multi().hSetNX(PENDING, series, new Date().toISOString()).hSetNX(UNTOLD, series, summary).exec()
    }
  })
}

/**
 * Gives `tell` the names of the events that the club hasn't heard about, to one caller at a time. They stay until it says
 * that the mail was sent, so the next call from Google tries again.
 */
export async function tellAboutNew(tell: (names: string[]) => Promise<boolean>): Promise<void> {
  const mayTell = () => withRedis(async redis =>
    (await redis.hLen(UNTOLD)) > 0 && (await redis.set(TELLING, '1', { condition: 'NX', expiration: { type: 'EX', value: SENDING_SECONDS } })) !== null)
  let told = true
  // Looks again afterwards: more events can have come while the mail was on its way.
  while (told && (await mayTell())) {
    try {
      const untold = await withRedis(redis => redis.hGetAll(UNTOLD))
      const ids = Object.keys(untold)
      if (ids.length === 0) continue // Someone else was just done with them.
      told = await tell(Object.values(untold))
      if (told) await withRedis(redis => redis.hDel(UNTOLD, ids))
    } finally {
      await withRedis(redis => redis.del(TELLING)).catch(() => {}) // The mark also ends by itself.
    }
  }
}

/** The events that wait. For a series it is the id of the series: compare with seriesId(). */
export async function getPendingEventIds(): Promise<Set<string>> {
  return withRedis(async redis => new Set(await redis.hKeys(PENDING)))
}

/** Closes an event for good. False when it was not waiting. */
export async function decideEvent(id: string): Promise<boolean> {
  return withRedis(async redis => {
    if (!(await redis.hExists(PENDING, seriesId(id)))) return false
    const [removed] = await redis.multi().hDel(PENDING, seriesId(id)).sAdd(DECIDED, seriesId(id)).hDel(UNTOLD, seriesId(id)).del(mailedKey(id)).execTyped()
    return removed > 0
  })
}

/**
 * Only one caller at a time may mail about an event, so a double click never sends two mails. The event keeps
 * waiting until decideEvent(), so nothing is lost if the server stops half-way.
 */
export async function startSending(id: string): Promise<boolean> {
  return withRedis(async redis => {
    if (!(await redis.set(sendingKey(id), '1', { condition: 'NX', expiration: { type: 'EX', value: SENDING_SECONDS } }))) return false
    if (await redis.hExists(PENDING, seriesId(id))) return true
    await redis.del(sendingKey(id))
    return false
  })
}

export async function stopSending(id: string): Promise<void> {
  await withRedis(redis => redis.del(sendingKey(id)))
}

export async function getMailed(id: string): Promise<Set<string>> {
  return withRedis(async redis => new Set(await redis.sMembers(mailedKey(id))))
}

/** How many of those who subscribe now already have the mail about an event. */
export async function countMailed(id: string): Promise<number> {
  const mailed = await getMailed(id)
  return mailed.size && (await getSubscribers()).filter(({ token }) => mailed.has(token)).length
}

export async function addMailed(id: string, tokens: string[]): Promise<void> {
  if (tokens.length === 0) return
  await withRedis(redis => redis.multi().sAdd(mailedKey(id), tokens).expire(mailedKey(id), MAILED_SECONDS).exec())
}
