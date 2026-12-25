import { describe, expect, it } from 'vitest'
import { ageOf, needsNoSignup } from '@/lib/activity-facts'

const about = (text: string, title = 'Sportstruck') => ({ title, text })

describe('what parents ask about an activity', () => {
  it('is for which ages, when the club has written it', () => {
    const ages = {
      'För barn 7-12 år. Ta med vatten.': '7–12 år',
      'Barn mellan 7 och 12 år får prova.': '7–12 år',
      'Från 6 år. Alla får vara med.': 'Från 6 år',
      'Barn 7 till 12 år': '7–12 år',
      'Kl. 10 för 7–9 år och kl. 13 för 10 – 12 år.': '7–9 år, 10–12 år',
      'Öppet för åk 4–6.': 'Åk 4–6',
    }
    for (const [text, age] of Object.entries(ages)) expect(ageOf(about(text)), text).toBe(age)
    expect(ageOf(about('', 'Judo 7–12 år'))).toBe('7–12 år')
  })

  it('and never an age that is about something else', () => {
    for (const text of ['Kom kl. 10–15.', 'Kliv IF fyller 10 år.', 'Vi började för 2–3 år sedan.', 'Klubben har funnits i över 9 år.', 'Hösten år 2027.',
      'Barn under 10 år behöver en vuxen.', 'Från 10 år får barn komma själva.', 'Barn 4–6 år behöver en vuxen.']) {
      expect(ageOf(about(text)), text).toBe('')
    }
  })

  it('is if they must sign up, and only the club can say no', () => {
    for (const text of ['Du behöver inte anmäla dig.', 'Ingen föranmälan krävs.', 'Anmälan behövs inte']) expect(needsNoSignup(about(text)), text).toBe(true)
    for (const text of ['', 'Du behöver anmäla dig.', 'Utan anmälan kan du inte vara med.', 'Ingen anmälan efter 1 mars.']) expect(needsNoSignup(about(text)), text).toBe(false)
  })
})
