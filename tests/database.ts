import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { vi } from 'vitest'

/** A real Postgres in memory with the tables of db/schema.sql. Use it with vi.mock('pg', async () => (await import('./database')).pg). */
const db = await PGlite.create()
await db.exec(readFileSync('db/schema.sql', 'utf8'))

/** Every question that the site asks, with its values. */
export const query = vi.fn((sql: string, values?: unknown[]) => db.query<Record<string, unknown>>(sql, values))
export const pg = {
  Client: class {
    query = query
    on() {}
    async connect() {}
    async end() {}
  },
}

export async function emptyDatabase() {
  await db.exec('truncate subscribers, events, mailed, marks')
  query.mockClear()
}
/** All that is saved, as one text. */
export const everythingSaved = async () =>
  JSON.stringify(await Promise.all(['subscribers', 'events', 'mailed', 'marks'].map(async table => (await db.query(`select * from ${table}`)).rows)))
