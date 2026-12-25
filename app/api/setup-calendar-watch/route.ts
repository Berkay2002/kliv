import { NextResponse } from 'next/server'
import { requireAdminOrCron } from '@/lib/admin-auth'
import { watchCalendar } from '@/lib/google'

/** Renews the watch that makes Google call our webhook. Run by the schedule in vercel.json. */
export async function GET(request: Request) {
  const denied = await requireAdminOrCron(request)
  if (denied) return denied

  try {
    return NextResponse.json({ expiration: (await watchCalendar()).expiration })
  } catch (error) {
    console.error('The calendar watch could not be renewed:', error instanceof Error ? error.message : 'unknown error')
    return NextResponse.json({ error: 'Could not renew the calendar watch' }, { status: 502 })
  }
}
