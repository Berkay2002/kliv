import { after, NextResponse } from 'next/server'
import { organizationInfo } from '@/config/content'
import { holidays, holidaysRunOut } from '@/config/holidays'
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

/** Here and not on GitHub, which turns scheduled runs off when a repository has been quiet for 60 days. */
const holidayMail = () => ({
  to: organizationInfo.contact.email,
  subject: 'Skolloven på webbplatsen tar snart slut',
  text: `Hej!

Webbplatsen berättar när nästa skollov är. Det sista lovet i listan är ${holidays.at(-1)!.name}, som börjar ${holidays.at(-1)!.start}. Sedan står det ingenting.

Vad ska du göra?
Skicka det här mejlet till den som sköter webbplatsen. Det kommer varje månad tills listan är påfylld.

Till den som sköter webbplatsen:
Lägg till nästa läsårs lov i config/holidays.ts. Där står också var datumen finns.`,
})

/** Renews the watch that makes Google call our webhook. Run by the schedule in vercel.json, also on the first of each month. */
export async function GET(request: Request) {
  const denied = await requireAdminOrCron(request)
  if (denied) return denied

  if (new Date().getUTCDate() === 1 && holidaysRunOut()) after(() => sendEmail(holidayMail()))
  try {
    return NextResponse.json({ expiration: (await watchCalendar()).expiration })
  } catch (error) {
    console.error('The calendar watch could not be renewed:', error instanceof Error ? error.message : 'unknown error')
    // Only our own messages: they name a setting or a status, never its value.
    await sendEmail(failureMail(error instanceof CalendarError ? error.message : 'No answer, or a private key that can\'t be read'))
    return NextResponse.json({ error: 'Could not renew the calendar watch' }, { status: 502 })
  }
}
