# KLIV IF website

Public site of Kliv Idrottsförening, a judo and youth sports club in Norra Botkyrka, Sweden. Live at www.klivif.se.
Next.js App Router, React, TypeScript, plain CSS, npm (`package-lock.json`). Visible text is Swedish.

## Commands

- First `npm ci` and `cp .env.example .env.local`. The public pages work with it as it is; each line says what it is for.
- `npm run dev`, `npm run build`, `npm run start -- -p <port>`
- `npm run typecheck`, `npm run lint`, `npm test`. GitHub runs them all, the audit and the build on every push (`.github/workflows/check.yml`).

## Where things are

- `config/content.ts`: text and image paths that the club edits. Keep content there, not in components.
- `config/legal.ts`: the privacy policy and the terms. Price, bankgiro and the first free training stand there too: change both files.
  Change `updated` with the text, and the privacy policy whenever the site starts to save or send something new.
- `config/holidays.ts`: the school holidays. **Add next school year's dates every summer.** The site mails the club monthly from three
  months before the list ends.
- `app/globals.css`: colours, type, links, buttons, forms, header, footer and the bars. Each page has its own small css file; `home.css` is one.
- `components/`: `PageHead` (top of inner pages), `PhotoBars`, `Week`, `TextPage`, `Form` with `Field`, `SignupForm`. `StepFallback` moves
  the bars in browsers without scroll timelines. `VisitCounter` counts visits, without the unsubscribe token.
- `lib/metadata.ts`: page titles, each used once (`tests/titles.test.ts`). `lib/structured-data.ts`: facts for search engines.
- `next.config.js`: security headers, and permanent redirects from old addresses. Add one when an address changes.
- `app/`: pages (`/`, `/judo`, `/lovaktiviteter`, `/aktivitet/[id]`, `/kontakta-oss`, legal pages, `/admin`) and API routes.
  `/kontakta-oss?amne=prova-judo` is the short form for the free trial, and `?aktivitet=<id>` tells which activity a question is about. `/tack` and `/skickades-inte` answer forms sent without
  JavaScript, and `/avsluta` ends the newsletter.
- `proxy.ts` and `lib/admin-auth.ts`: Clerk sign-in. Only `ADMIN_USER_EMAIL` is an administrator.
- `lib/google.ts`, `lib/activities.ts`: activities live in Google Calendar. The extra fields are lines in the description.
  `lib/week.ts` turns a period into the days of `Week`. `lib/calendar-file.ts` writes `/aktivitet/[id]/kalender.ics`.
  The webhook queues new events and tells the club, again at the next call if the mail server was down. An administrator decides on
  `/admin` if subscribers get a mail.
- `app/api/setup-calendar-watch`: Google's watch ends after a week, so `vercel.json` renews it every third day. The same job reminds about
  the holidays. The club gets a mail when it fails.
- `app/admin/`: `Admin` (question, list, form), `ActivityForm`, `Ask` (asks once more), `draft.ts` (form fields to and from an activity),
  `upload.ts` (pictures to Cloudinary).
  The preview draws `app/aktivitet/[id]/ActivityArticle.tsx`, the same component as the public page.
  Browser code imports `lib/activity-dates.ts` and `lib/activity-facts.ts` (age, price and sign-up: only what the club filled in, never guessed from the text),
  never `lib/activities.ts`, which brings Google's client.
- `lib/subscribers.ts` (all of Redis), `lib/newsletter.ts`, `lib/email.ts` (SMTP): newsletter addresses, mails and unsubscribing. A new address
  gets a welcome mail with a way out instead of a question to confirm, at most 30 mails an hour.
- `app/api/`: `contact`, `subscribers`, `admin/events`, `admin/notify`, the calendar webhook, the renewal of its watch and
  `refresh-pages`, which opens the pages just after midnight. `vercel.json` schedules the last two (UTC).
  `lib/forms.ts` answers both fetch and forms without JavaScript.
- `tests/`: Vitest. `api-access.test.ts` finds every API route and proves that strangers are refused.
- `.env.example`: every setting and what stops without it (`tests/settings.test.ts` empties each one). `GOOGLE_API_BASE` points the calendar at a local stand-in.

## Design

- Bars cut at 30 degrees like the club's mark, on white, with planned empty space. No equal cards, icon tiles, pills, gradients or shadows elsewhere.
- Per page at most one large cut moment and one information bar (`Week`). Forms, legal pages, errors and admin get the small cut.
- Red is only for the trial button and the one day that matters. Sage (`--sage`) is one quiet surface per page. Everything else is black.
- Only the start page pins a section. The header, and the contents of a legal page, stay in view. Motion is CSS, moves transform or opacity, and disappears with reduced motion.
- Shared layouts change with `@container page (…rem)`, not `@media`, so they also fit when the visitor has made the text larger. Test at 200 %.
- Every form works without JavaScript. Plain Swedish: about 10 words per sentence, never over 18.

## Rules

- Never invent facts about the club: no names, prices, times, numbers, results, partners or quotes that the repo lacks.
- The photos show real people, many of them children. Don't alter them, send them to an image model or another service,
  or add names to them. Never pass a generated picture off as the club.
- Every API route that reads personal data, sends mail or changes anything calls `requireAdminAuth()` or checks a secret. Three are open to
  everyone by design, and never tell a visitor who subscribes:
  - `contact` mails only the club. `subscribers` adds one address and sends it at most one welcome mail, 30 an hour and 100 a day in all.
    Both have a hidden field for robots, and `maySend()` in `lib/subscribers.ts` limits each network: 10 messages and 20 sign-ups an hour.
  - `subscribers/unsubscribe` removes one address, and only for the random token from that person's own mail.
- Never log or return an email address or a key. `tests/no-secrets.test.ts` lets everything fail and reads the log.
- `.env.local` holds placeholders. Never put real keys in the repo, which is public.
- Pushing to `main` publishes the site. Push or deploy only when the owner asks.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
