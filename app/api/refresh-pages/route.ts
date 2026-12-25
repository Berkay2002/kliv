import { NextResponse } from 'next/server'
import { requireAdminOrCron } from '@/lib/admin-auth'
import { siteUrl } from '@/lib/site'

/**
 * A page that nobody has opened for a while is shown once more as it was, and made anew after that. The schedule in
 * vercel.json is that first visitor just after midnight, so that nobody else sees yesterday's activity as the next one.
 */
export async function GET(request: Request) {
  const denied = await requireAdminOrCron(request)
  if (denied) return denied

  const pages = await Promise.all(
    ['/', '/lovaktiviteter'].map(path =>
      fetch(`${siteUrl}${path}`, { cache: 'no-store', signal: AbortSignal.timeout(20_000) }).then(({ ok }) => ok, () => false)),
  )
  return pages.every(Boolean) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'A page did not answer' }, { status: 502 })
}
