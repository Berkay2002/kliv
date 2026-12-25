import { expect, it, vi } from 'vitest'
import { shareImage } from '@/lib/share-image'

const latin = Array.from({ length: 0x180 - 0x20 }, (_, i) => String.fromCodePoint(0x20 + i)).join('')

it.each([
  ['an emoji', 'Fotboll ⚽ på lovet 👨‍👩‍👧'],
  ['another alphabet', 'كرة القدم'],
  ['a letter and its ring as two characters', 'Pa\u030a lovet'],
  ['every western letter and sign', `${latin}–—‘’“”•…`],
])('draws a title with %s without asking any server outside', async (_, title) => {
  const real = fetch
  const outside: string[] = []
  vi.stubGlobal('fetch', async (url: string) => {
    if (String(url).startsWith('data:')) return real(url) // the library loads a part of itself this way
    outside.push(String(url))
    throw new Error('no network')
  })
  const image = Buffer.from(await (await shareImage({ title, facts: [title], days: [['mån', '1', 'mars']] })).arrayBuffer())
  expect(image.subarray(1, 4).toString()).toBe('PNG')
  expect(outside).toEqual([])
  vi.unstubAllGlobals()
})
