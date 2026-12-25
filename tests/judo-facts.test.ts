import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { judoFacts } from '@/config/content'

it('has the training day and time in one place, so that the club changes them once', () => {
  const texts = readFileSync('config/content.ts', 'utf8').replace(/\/\/.*|\/\*[^]*?\*\//g, '').split('export const judoFacts')[1]
  expect(texts.match(/(mån|tis|ons|tors|fre|lör|sön)dag/gi)).toBeNull()
  expect(texts).not.toContain(judoFacts.start)
  expect(texts).not.toContain(judoFacts.end)
})
