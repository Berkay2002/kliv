import { NextResponse } from 'next/server';
import { requireAdminOrCron } from '@/lib/admin-auth';
import { setupGoogleCalendarWatch } from '@/lib/google-calendar-watch';

/** Run by the schedule in vercel.json, which sends CRON_SECRET with a GET request, or by the administrator. */
export async function GET(request: Request) {
  const authError = await requireAdminOrCron(request);
  if (authError) return authError;

  const watch = await setupGoogleCalendarWatch();
  if (!watch) {
    return NextResponse.json({ error: 'Failed to setup Google Calendar watch' }, { status: 500 });
  }
  return NextResponse.json({ message: 'Google Calendar watch setup successful', expiration: watch.expiration });
}
