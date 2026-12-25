import { expect, it } from 'vitest'
import * as content from '@/config/content'
import * as legal from '@/config/legal'

it('never lets a line end inside "750 kr" or "2–3 arbetsdagar"', () => {
  const texts = JSON.stringify([content, legal])
  expect(texts).toContain('750\u00a0kr')
  expect(texts.match(/.{20}(\d kr\b|\d–\d+ arbetsdagar)/g)).toBeNull()
})

it('never lets a line end inside "7–12"', () => {
  const { homePage, judoPage } = content
  for (const text of [homePage.hero.titleLines.join(' '), judoPage.title, judoPage.training.age.text]) expect(text).toContain('7\u2060–\u206012 år')
})
