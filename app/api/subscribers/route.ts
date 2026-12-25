import { NextResponse } from 'next/server';
import { addSubscriber } from '@/lib/subscribers';

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const input = body && typeof body === 'object' && 'email' in body ? body.email : null;
  const email = typeof input === 'string' ? input.trim().toLowerCase() : '';

  if (email.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]{2,}$/.test(email)) {
    return NextResponse.json({ message: 'Ange en giltig e-postadress.' }, { status: 400 });
  }

  try {
    await addSubscriber(email);
    // The same answer for a new and a known address, so nobody can test who subscribes.
    return NextResponse.json({ message: 'Tack! Vi mejlar dig när det finns nya aktiviteter.' });
  } catch {
    return NextResponse.json(
      { message: 'Det gick inte att spara din adress just nu. Försök igen senare.' },
      { status: 503 },
    );
  }
}
