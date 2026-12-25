import { describe, expect, it } from 'vitest'
import { factLine, isOwnHall, readFacts, shortPlace } from '@/lib/activity-facts'
import { parseDescription, toActivity } from '@/lib/activities'

it('gives the way from the metro only to our own hall', () => {
  const places = ['Kärsbyhallen', 'kärsbyhallen, tomtbergavägen 370a', 'Kärsbyhallen, Tomtbergavägen 370A, Norsborg', 'Kärsbyhallen Tomtbergavägen 370A 145 71 Norsborg']
  for (const place of places) expect(isOwnHall(place), place).toBe(true)
  for (const place of ['', 'Kärsby idrottsplats, bakom Kärsbyhallen', 'Kärsbyhallens parkering', 'Kärsbyhallen eller Folkets hus', 'Tomtbergavägen 370B']) expect(isOwnHall(place), place).toBe(false)
  expect([places[3], 'Folkets hus, Fittja'].map(shortPlace)).toEqual(['Kärsbyhallen', 'Folkets hus, Fittja'])
})

const empty = { age: '', price: '', signup: '' }

describe('what parents ask about an activity', () => {
  it('is told in one line, with only what the club has filled in', () => {
    expect(factLine({ age: '7-12', price: '0', signup: 'no' })).toBe('7\u2060–\u206012\u00a0år. Gratis. Anmälan behövs\u00a0inte.')
    expect(factLine({ age: 'alla barn', price: '1500', signup: 'yes' })).toBe('Alla barn. Kostar 1\u00a0500\u00a0kr. Anmälan behövs.')
    expect(factLine({ ...empty, price: '50' })).toBe('Kostar 50\u00a0kr.')
    expect(factLine({ ...empty, age: 'från 7' })).toBe('Från 7\u00a0år.')
    expect(factLine(empty)).toBe('')
  })

  it('may be written in the ways people write', () => {
    const read = (name: 'age' | 'price', typed: string) => readFacts({ ...empty, [name]: typed })[name]
    for (const age of ['7-12', '7–12', ' 7 – 12 år ', '7 till 12', '07-12']) expect(read('age', age), age).toBe('7-12')
    for (const age of ['alla', 'Alla barn']) expect(read('age', age), age).toBe('alla barn')
    for (const age of ['från 7', 'Från 7 år', 'från 07']) expect(read('age', age), age).toBe('från 7')
    for (const age of ['', '7', '12-7', 'ledare 16-20', '7-12 och 13-15', 'från 7 till', 'från sju']) expect(read('age', age), age).toBe('')
    for (const [typed, price] of [['0', '0'], ['gratis', '0'], ['50', '50'], ['50 kr', '50'], ['050', '50'], ['50:-', '50'], ['1 000', '1000'], ['1\u00a0500 kr', '1500'], ['1\u202f500', '1500'], ['12\u2009000:-', '12000']]) expect(read('price', typed), typed).toBe(price)
    for (const price of ['', '-50', '50-100', '49,50', 'gratis fika', '1e3', '1 00', '1 0000', '100 200 300']) expect(read('price', price), price).toBe('')
    expect(readFacts({ ...empty, signup: 'maybe' })).toEqual(empty)
  })

  it('is never guessed from the text', () => {
    for (const text of ['Kostar 50', 'Gratis för barn 7–12 år.', 'Våra ledare är 16-20 år.', 'Medlemmar behöver inte anmäla sig. Alla andra måste.', 'Pris: 50 kr']) {
      const activity = toActivity({ id: '1', summary: text, description: text, start: { date: '2099-01-01' } })
      expect(factLine(activity), text).toBe('')
      expect(factLine(parseDescription(`content: ${text}`)), text).toBe('')
    }
  })
})
