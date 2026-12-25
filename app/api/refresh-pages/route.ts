import { NextResponse } from 'next/server'
import { requireAdminOrCron } from '@/lib/admin-auth'
import { openPages } from '@/lib/open-pages'
import { siteUrl } from '@/lib/site'

/** Called just after midnight (vercel.json), so that nobody sees yesterday's activity as the next one. */
export async function GET(request: Request) {
  const denied = await requireAdminOrCron(request)
  if (denied) return denied

  return (await openPages(siteUrl)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'A page did not answer' }, { status: 502 })
}
