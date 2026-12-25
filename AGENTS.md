# KLIV IF website

Public site of Kliv Idrottsförening, a judo and youth sports club in Norra Botkyrka, Sweden. Live at www.klivif.se.
Next.js App Router, React, TypeScript, plain CSS, npm (`package-lock.json`). Visible text is Swedish.

## Commands

- First `npm ci` and `cp .env.example .env.local`. The public pages work with it as it is; each line says what it is for.
- `npm run dev`, `npm run build`, `npm run start -- -p <port>`
- `npm run typecheck`, `npm run lint`, `npm test`. GitHub runs them all, the audit and the build on every push (`.github/workflows/check.yml`).

## Where things are

- `config/content.ts`: text and image paths that the club edits. Keep content there, not in components.
  Photos are cached for 31 days, so **give a changed photo a new file name**, and change its path here.
- `config/legal.ts`: the privacy policy and the terms. Price, bankgiro and the first free training stand there too: change both files.
  Change `updated` with the text, and the privacy policy whenever the site starts to save or send something new.
- `config/holidays.ts`: the school holidays. **Add next school year's dates every summer.** The site mails the club monthly from three
  months before the list ends.
- `app/globals.css`: colours, type, links, buttons, forms, header, footer and the bars. A page that needs more has a small css file of its own, like `home.css`.
- `components/`: `PageHead` (top of inner pages), `PhotoBars`, `Week`, `TrainingWeek` (the trial that was booked), `TextPage`, `Form` with `Field` (`keep` for what must not be sent twice), `SignupForm`. `StepFallback` moves
  the bars in browsers without scroll timelines. `PageFocus` moves the keyboard focus to the new page. `VisitCounter` counts visits, without the unsubscribe token.
- `lib/metadata.ts`: title, description and share picture of each page, each used once (`tests/titles.test.ts`).
  The start page, judo and the holidays have a finished picture. `lib/share-image.tsx` draws the others from the page's title: `app/dela/[name]` for five fixed pages,
  and `app/aktivitet/[id]/dela.png` for an activity without a photo. `lib/familjen-bold.ttf` is the font they need. Signs outside it, like emoji, are left out,
  or next/og would fetch them from another server. The words in a finished picture are part of it: when they change, make a new picture with a new name.
  `lib/structured-data.ts`: facts for search engines.
- `next.config.js`: security headers, and permanent redirects from old addresses. Add one when an address changes.
- `app/`: pages (`/`, `/judo`, `/lovaktiviteter`, `/aktivitet/[id]`, `/om-oss`, `/kontakta-oss`, legal pages, `/admin`) and API routes.
  `/kontakta-oss?amne=prova-judo` is the short form for the free trial, and `?aktivitet=<id>` tells which activity a question is about. `/tack` and `/skickades-inte` answer forms sent without
  JavaScript, and `/avsluta` ends the newsletter.
- `proxy.ts` and `lib/admin-auth.ts`: Clerk sign-in. Only `ADMIN_USER_EMAIL` is an administrator. `proxy.ts` only reads who is signed in, and accepts
  sign-ins made on the site itself, on the preview or on localhost (`tests/sign-in.test.ts`). Every page and route checks for itself who gets in: a new page under
  `/admin` starts with `auth.protect()` and `isAuthorizedAdmin()`. Clerk's own pages show the sign-in, so it has no page here.
- `lib/google.ts`, `lib/activities.ts`: activities live in Google Calendar. The extra fields are lines in the description.
  The browser chooses the id of a new activity (`newId`), so saving it twice changes it instead of adding another.
  `lib/week.ts` turns a period into the days of `Week`. `lib/calendar-file.ts` writes `/aktivitet/[id]/kalender.ics`.
  The webhook queues new events and tells the club, again at the next call if the mail server was down. An administrator decides on
  `/admin` if subscribers get a mail.
- `app/api/setup-calendar-watch`: Google's watch ends after a week, so `vercel.json` renews it every third day. The same job reminds about
  the holidays. The club gets a mail when it fails.
- `app/admin/`: `Admin` (question, list, form), `ActivityForm`, `Ask` (asks once more), `draft.ts` (form fields to and from an activity),
  `upload.ts` (pictures to Cloudinary), `layers.ts` (what Back closes: the form, the preview, a question).
  The preview draws `app/aktivitet/[id]/ActivityArticle.tsx`, the same component as the public page.
  Browser code imports `lib/activity-dates.ts` and `lib/activity-facts.ts` (age, price and sign-up: only what the club filled in, never guessed from the text),
  never code from `lib/activities.ts`, which brings Google's client. `import type` is fine.
- `lib/subscribers.ts` (all of the database, Neon Postgres in Frankfurt; the site runs beside it, `regions` in `vercel.json`), `db/schema.sql` (its tables: change it, then run it by hand), `lib/newsletter.ts`, `lib/email.ts` (SMTP): newsletter addresses, mails and unsubscribing. A new address
  gets a welcome mail with a way out instead of a question to confirm, at most 30 mails an hour.
- `app/api/`: `contact`, `subscribers`, `admin/events`, `admin/notify`, the calendar webhook, the renewal of its watch and
  `refresh-pages`, which opens the pages just after midnight and removes old codes from the database. A save on `/admin` opens the pages too (`lib/open-pages.ts`). `vercel.json` schedules the last two (UTC).
  `lib/forms.ts` answers both fetch and forms without JavaScript.
- `tests/`: Vitest. `database.ts` is a real Postgres in memory. `api-access.test.ts` finds every API route and proves that strangers are refused.
- `.env.example`: every setting and what stops without it (`tests/settings.test.ts` empties each one). `GOOGLE_API_BASE` points the calendar at a local stand-in.

## Design

- Bars cut at 30 degrees like the club's mark, on white, with planned empty space. No equal cards, icon tiles, pills, gradients or shadows elsewhere.
- Per page at most one large cut moment and one information bar (`Week`). Only `/om-oss` has more: its two photos and its four bars are cut. Forms, legal pages, `/avsluta`, a missing activity, errors and admin get the small cut.
  The 404 page carries the whole mark, and so do `/tack` and `/skickades-inte` on a wide screen (`not-found.css`, `answer.css`). After a booked trial, `/tack` shows the week.
- Red is only for the trial button and the one day that matters. Sage (`--sage`) is one quiet surface per page. Text and bars are black, and only small hints, the edges of fields and what waits are grey (`--grey`).
- Only the start page pins a section. The header stays in view, except on `/admin`, and so do the contents of a legal page on a wide screen.
  Motion is CSS and moves transform or opacity. With reduced motion only the small answers of a button are left: its colour, its press and the fade of the one in the header.
- Shared layouts change with `@container page (…rem)`, not `@media`, so they also fit when the visitor has made the text larger. Test at 200 %.
- Every form works without JavaScript, except `/admin`. Plain Swedish: about 10 words per sentence, never over 18.

## Rules

- Never invent facts about the club: no names, prices, times, numbers, results, partners or quotes that the repo lacks.
  Left out until the club has confirmed them: the trainer's grade, parking, that the leaders are trained, Maria's address and how fast the club answers. The git history has them.
- The photos show real people, many of them children. Don't alter them, send them to an image model or another service,
  or add names to them. Never pass a generated picture off as the club.
- Every API route that reads personal data, sends mail or changes anything calls `requireAdminAuth()` or checks a secret. Three are open to
  everyone by design, and never tell a visitor who subscribes:
  - `contact` mails only the club. `subscribers` adds one address and sends it at most one welcome mail, 30 an hour and 100 a day in all.
    The same contact form sent twice within ten minutes is one mail (`startForm()`), recognised by a code that nobody can read.
    Both have a hidden field for robots, and `maySend()` in `lib/subscribers.ts` limits each network: 10 messages and 20 sign-ups an hour.
  - `subscribers/unsubscribe` removes one address, and only for the random token from that person's own mail.
- Never log or return an email address or a key. `tests/no-secrets.test.ts` lets everything fail and reads the log.
- `.env.local` holds placeholders. Never put real keys in the repo, which is public.
- Pushing to `main` publishes the site. Push or deploy only when the owner asks.
