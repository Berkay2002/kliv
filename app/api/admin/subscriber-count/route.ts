import { NextResponse } from 'next/server';
import { requireAdminAuth } from '@/lib/admin-auth';
import { getSubscribers } from '@/lib/subscribers';

/** The number of subscribers. The addresses themselves never leave the server. */
export async function GET() {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  try {
    return NextResponse.json({ count: (await getSubscribers()).length });
  } catch {
    return NextResponse.json({ error: 'Subscriber storage is unavailable' }, { status: 503 });
  }
}
