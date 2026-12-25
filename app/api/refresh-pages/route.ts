import { NextResponse } from 'next/server'
import { requireAdminOrCron } from '@/lib/admin-auth'
import { openPages } from '@/lib/open-pages'
import { siteUrl } from '@/lib/site'
import { forgetOldMarks } from '@/lib/subscribers'

/** Called just after midnight (vercel.json), so that nobody sees yesterday's activity as the next one. Old codes leave the database too. */
export async function GET(request: Request) {
  const denied = await requireAdminOrCron(request)
  if (denied) return denied

  const [opened, forgot] = await Promise.all([openPages(siteUrl), forgetOldMarks().catch(forgetOldMarks).then(() => true, error => { console.error('Old codes are left:', error.message) })])
  return opened && forgot ? NextResponse.json({ ok: true }) : NextResponse.json({ error: opened ? 'The database did not answer' : 'A page did not answer' }, { status: 502 })
}
