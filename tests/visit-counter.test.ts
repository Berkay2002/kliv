import { expect, it, vi } from 'vitest'
import { VisitCounter } from '@/components/VisitCounter'

vi.mock('@vercel/analytics/next', () => ({ Analytics: () => null }))

it('keeps the unsubscribe token, the key to one reader, out of the statistics', () => {
  const { beforeSend } = VisitCounter().props
  const counted = (url: string) => beforeSend({ type: 'pageview', url }).url
  expect(counted('https://www.klivif.se/avsluta?token=secret')).toBe('https://www.klivif.se/avsluta')
  expect(counted('https://www.klivif.se/avsluta?token=secret&svar=503&token=again')).toBe('https://www.klivif.se/avsluta?svar=503')
  expect(counted('https://www.klivif.se/kontakta-oss?amne=prova-judo')).toBe('https://www.klivif.se/kontakta-oss?amne=prova-judo')
})
