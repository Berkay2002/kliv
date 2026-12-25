import { beforeEach, describe, expect, it, vi } from 'vitest'
import { findActivity } from '@/app/aktivitet/[id]/find'

const find = (id: string) => findActivity({ params: Promise.resolve({ id }) })

describe('the address of an activity', () => {
  beforeEach(() => {
    vi.stubEnv('GOOGLE_CALENDAR_ID', 'x')
    vi.stubEnv('GOOGLE_CALENDAR_API_KEY', 'x')
    vi.stubGlobal('fetch', async () => Response.json({ items: [{ id: 'lov_20990101T090000Z', start: { date: '2099-01-01' }, end: { date: '2099-01-02' } }] }))
  })

  it('leads to the activity, or to nothing when it is broken or unknown', async () => {
    expect((await find('lov_20990101T090000Z'))?.start).toBe('2099-01-01')
    for (const id of ['%E0', '50%', '50%25', 'a/b', 'lov']) expect(await find(id), id).toBeUndefined()
  })
})
