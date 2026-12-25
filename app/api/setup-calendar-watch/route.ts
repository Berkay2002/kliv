import { NextResponse } from 'next/server'
import { organizationInfo } from '@/config/content'
import { requireAdminOrCron } from '@/lib/admin-auth'
import { sendEmail } from '@/lib/email'
import { CalendarError, watchCalendar } from '@/lib/google'

/** Google and the mail server may both be slow. */
export const maxDuration = 60

/** Tells the club, because nobody reads the log. The watch lives for a week and is renewed every third day. */
const failureMail = (reason: string) => ({
  to: organizationInfo.contact.email,
  subject: 'Webbplatsen får inte kontakt med kalendern',
  text: `Hej!

Webbplatsen försökte koppla ihop sig med er Google-kalender. Det gick inte.

Vad ska du göra?
– Första gången: ingenting. Webbplatsen försöker igen inom tre dagar.
– Om det här mejlet kommer igen: skicka det till den som sköter webbplatsen.

Vad händer annars?
Nya aktiviteter syns på webbplatsen som vanligt. Men efter några dagar får ni inget mejl om dem. Då kan ni inte heller mejla dem till prenumeranterna.

Till den som sköter webbplatsen:
${reason}. Se loggen för /api/setup-calendar-watch hos Vercel.`,
})

/** Renews the watch that makes Google call our webhook. Run by the schedule in vercel.json. */
export async function GET(request: Request) {
  const denied = await requireAdminOrCron(request)
  if (denied) return denied

  try {
    return NextResponse.json({ expiration: (await watchCalendar()).expiration })
  } catch (error) {
    console.error('The calendar watch could not be renewed:', error instanceof Error ? error.message : 'unknown error')
    // Only our own messages: they name a setting or a status, never its value.
    await sendEmail(failureMail(error instanceof CalendarError ? error.message : 'No answer, or a private key that can\'t be read'))
    return NextResponse.json({ error: 'Could not renew the calendar watch' }, { status: 502 })
  }
}
