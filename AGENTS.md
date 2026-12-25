# KLIV IF website

Public site of Kliv Idrottsförening, a judo and youth sports club in Norra Botkyrka, Sweden. Live at www.klivif.se.
Next.js App Router, React, TypeScript, plain CSS, npm (`package-lock.json`). Visible text is Swedish.

## Commands

- `npm ci`, `npm run dev`, `npm run build`, `npm run start -- -p <port>`
- `npm run typecheck`, `npm run lint`, `npm test`. GitHub runs them all, the audit and the build on every push (`.github/workflows/check.yml`).

## Where things are

- `config/content.ts`: text and image paths that the club edits. Keep content there, not in components.
- `app/globals.css`: colours, type, links, buttons, forms, header, footer and the bars. Each page has its own small css file; `home.css` is one.
- `components/`: `PageHead` (top of inner pages), `PhotoBars`, `Week`, `TextPage`, `Form` with `Field`, `SignupForm`. `lib/metadata.ts`: page titles.
- `app/`: pages (`/`, `/judo`, `/lovaktiviteter`, `/aktivitet/[id]`, `/kontakta-oss`, legal pages, `/admin`) and API routes.
  `/kontakta-oss?amne=prova-judo` is the short form for the free trial. `/tack`, `/tack/lovaktiviteter` and `/skickades-inte` answer forms sent without
  JavaScript, and `/avsluta` ends the newsletter.
- `proxy.ts` and `lib/admin-auth.ts`: Clerk sign-in. Only `ADMIN_USER_EMAIL` is an administrator.
- `lib/google.ts`, `lib/activities.ts`: activities live in Google Calendar. The extra fields are lines in the description.
  `lib/week.ts` turns a period into the days of `Week`. `lib/calendar-file.ts` writes `/aktivitet/[id]/kalender.ics`.
  The webhook queues new events; an administrator decides on `/admin` if subscribers get a mail.
- `app/admin/`: `Admin` (question, list, form), `ActivityForm`, `Ask` (asks once more), `draft.ts` (form fields to and from an activity),
  `upload.ts` (pictures to Cloudinary).
  The preview draws `app/aktivitet/[id]/ActivityArticle.tsx`, the same component as the public page.
  Browser code imports `lib/activity-dates.ts` and `lib/activity-facts.ts` (age, price and sign-up, read from the text), never `lib/activities.ts`, which brings Google's client.
- `lib/subscribers.ts` (Redis), `lib/newsletter.ts`, `lib/email.ts` (SMTP): newsletter addresses, mails and unsubscribing.
- `app/api/`: `contact`, `subscribers`, `admin/events`, `admin/notify`, the calendar webhook, the renewal of its watch and `refresh-pages`, which
  opens the pages just after midnight. `vercel.json` schedules the last two (UTC). `lib/forms.ts` answers both fetch and forms without JavaScript.
- `tests/`: Vitest. `api-access.test.ts` finds every API route and proves that strangers are refused.
- `.env.example`: every setting. `GOOGLE_API_BASE` points the calendar at a local stand-in.

## Design

- Bars cut at 30 degrees like the club's mark, on white, with planned empty space. No equal cards, icon tiles, pills, gradients or shadows elsewhere.
- Per page at most one large cut moment and one information bar (`Week`). Forms, legal pages, errors and admin get the small cut.
- Red is only for the trial button and the one day that matters. Sage (`--sage`) is one quiet surface per page. Everything else is black.
- Only the start page pins anything. Motion is CSS, moves transform or opacity, and disappears with reduced motion.
- Every form works without JavaScript. Plain Swedish: about 10 words per sentence, never over 18.

## Rules

- Never invent facts about the club: no names, prices, times, numbers, results, partners or quotes that the repo lacks.
- The photos show real people, many of them children. Don't alter them, send them to an image model or another service,
  or add names to them. Never pass a generated picture off as the club.
- Every API route that reads personal data, sends mail or changes anything calls `requireAdminAuth()` or checks a secret.
- Never log or return an email address or a key.
- `.env.local` holds placeholders. Never put real keys in the repo, which is public.
- Pushing to `main` publishes the site. Push or deploy only when the owner asks.
