# KLIV IF website

Public site of Kliv Idrottsförening, a judo and youth sports club in Norra Botkyrka, Sweden. Live at www.klivif.se.
Next.js App Router, React, TypeScript, Tailwind 4, npm (`package-lock.json`). Visible text is Swedish.

## Commands

- `npm ci`, `npm run dev`, `npm run build`, `npm run start -- -p <port>`
- `npm run typecheck`, `npm run lint`, `npm test`

## Where things are

- `config/content.ts`: text and image paths that the club edits. Keep content there, not in components.
- `app/klivet.css`, `components/klivet/`: the look of the start page, header and footer (bars cut like the logo, scroll-driven steps).
- `app/`: pages (`/`, `/judo`, `/lovaktiviteter`, `/aktivitet/[id]`, `/kontakta-oss`, legal pages, `/admin`) and API routes.
- `proxy.ts` and `lib/admin-auth.ts`: Clerk sign-in. Only `ADMIN_USER_EMAIL` is an administrator.
- `lib/google.ts`, `lib/activities.ts`: activities live in Google Calendar. The extra fields are lines in the description.
  The webhook queues new events; an administrator decides on `/admin` if subscribers get a mail.
- `lib/subscribers.ts` (Redis), `lib/newsletter.ts`, `lib/email.ts` (SMTP): newsletter addresses, mails and unsubscribing.
- `app/api/`: `contact`, `subscribers`, `admin/events`, `admin/notify`, the calendar webhook and the renewal of its watch, which
  `vercel.json` schedules. `lib/forms.ts` answers both fetch and forms without JavaScript.
- `tests/`: Vitest. `api-access.test.ts` finds every API route and proves that strangers are refused.
- `.env.example`: every setting. `GOOGLE_API_BASE` points the calendar at a local stand-in.

## Rules

- Never invent facts about the club: no names, prices, times, numbers, results, partners or quotes that the repo lacks.
- The photos show real people, many of them children. Don't alter them, send them to an image model or another service,
  or add names to them. Never pass a generated picture off as the club.
- Every API route that reads personal data, sends mail or changes anything calls `requireAdminAuth()` or checks a secret.
- Never log or return an email address or a key.
- `.env.local` holds placeholders. Never put real keys in the repo, which is public.
- Pushing to `main` publishes the site. Push or deploy only when the owner asks.
