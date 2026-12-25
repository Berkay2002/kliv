import { describe, expect, it } from 'vitest'
import { emailFaults } from '@/config/content'
import { emailFault } from '@/lib/email'

describe('emailFault', () => {
  it.each(['anna@gmail.com', 'a.b+c@x.co.uk', 'anna@åkeri.se'])('accepts %s', text => expect(emailFault(text)).toBeUndefined())

  it('is quick with a very long text', () => {
    const started = Date.now()
    expect(emailFault('@' + 'å'.repeat(1_000_000))).toBe(emailFaults.other)
    expect(Date.now() - started).toBeLessThan(500)
  })

  it.each([
    ['anna', 'noAt'],
    ['anna.gmail.com', 'noAt'],
    ['anna @gmail.com', 'space'],
    ['a@x.se b@y.se', 'space'],
    ['anna@gmail.com.', 'end'],
    ['åsa@exempel.se', 'letters'],
    ['anna@gmail,com', 'comma'],
    ['anna@gmail', 'noEnding'],
    ['@gmail.com', 'other'],
    ['a,b@c.se', 'other'],
  ] as const)('says what is wrong with %s', (text, fault) => expect(emailFault(text)).toBe(emailFaults[fault]))
})
