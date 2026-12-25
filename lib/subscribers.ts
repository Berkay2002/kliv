import { randomBytes } from 'node:crypto'
import { createClient } from 'redis'

const client = createClient({
  url: process.env.REDIS_URL,
  // One attempt per request. The next request tries again.
  socket: { connectTimeout: 3000, reconnectStrategy: false },
  disableOfflineQueue: true,
})

client.on('error', err => console.error('Redis client error:', err instanceof Error ? err.name : 'unknown'))

/** Redis can accept a connection and then never answer, so each piece of work has a hard limit. */
const REDIS_DEADLINE_MS = 4000

let connecting: Promise<unknown> | null = null

/** Throws when Redis is not configured or does not answer in time. Callers turn that into a clear message. */
async function withRedis<T>(work: (redis: typeof client) => Promise<T>): Promise<T> {
  if (!process.env.REDIS_URL) throw new Error('REDIS_URL is not configured')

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
    return await Promise.race([run(), deadline])
  } finally {
    clearTimeout(timer)
  }
}

/** Set of addresses. */
const SUBSCRIBERS = 'email_subscribers'
/** Hash from address to the random token in that person's unsubscribe links. */
const TOKENS = 'subscriber_tokens'
/** Hash whose keys are the calendar events that wait for the administrator's decision about a mail. */
const PENDING = 'pending_events'
/** Set of events that have been decided, so that one activity is never mailed twice. */
const DECIDED = 'decided_events'

export async function addSubscriber(email: string): Promise<void> {
  await withRedis(redis => redis.sAdd(SUBSCRIBERS, email))
}

export async function countSubscribers(): Promise<number> {
  return withRedis(redis => redis.sCard(SUBSCRIBERS))
}

/** Every subscriber with the token for their unsubscribe link. Tokens are made the first time they are needed. */
export async function getSubscribers(): Promise<{ email: string; token: string }[]> {
  return withRedis(async redis => {
    const [emails, tokens] = await Promise.all([redis.sMembers(SUBSCRIBERS), redis.hGetAll(TOKENS)])
    const missing = Object.fromEntries(emails.filter(email => !tokens[email]).map(email => [email, randomBytes(24).toString('base64url')]))
    if (Object.keys(missing).length > 0) await redis.hSet(TOKENS, missing)
    return emails.map(email => ({ email, token: tokens[email] ?? missing[email] }))
  })
}

/** Removes the person who owns the token. False when nobody does, for example because they already left. */
export async function unsubscribe(token: string): Promise<boolean> {
  return withRedis(async redis => {
    const owner = Object.entries(await redis.hGetAll(TOKENS)).find(([, value]) => value === token)?.[0]
    if (!owner) return false
    await redis.multi().sRem(SUBSCRIBERS, owner).hDel(TOKENS, owner).exec()
    return true
  })
}

/** Remembers new events and returns the ids that were not known before. */
export async function addPendingEvents(ids: string[]): Promise<string[]> {
  return withRedis(async redis => {
    const added: string[] = []
    for (const id of ids) {
      if (await redis.sIsMember(DECIDED, id)) continue
      if (await redis.hSetNX(PENDING, id, new Date().toISOString())) added.push(id)
    }
    return added
  })
}

export async function getPendingEventIds(): Promise<Set<string>> {
  return withRedis(async redis => new Set(await redis.hKeys(PENDING)))
}

/** Takes the decision about an event. Only one caller gets true, so a double click never sends two mails. */
export async function decideEvent(id: string): Promise<boolean> {
  return withRedis(async redis => {
    const [removed] = await redis.multi().hDel(PENDING, id).sAdd(DECIDED, id).execTyped()
    return removed > 0
  })
}

/** Puts an event back in the queue when no mail could be sent. */
export async function reopenEvent(id: string): Promise<void> {
  await withRedis(redis => redis.multi().sRem(DECIDED, id).hSet(PENDING, id, new Date().toISOString()).exec())
}
