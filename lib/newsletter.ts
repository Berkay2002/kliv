import { organizationInfo } from '@/config/content'
import { formatDays, formatTime, type Activity } from './activities'
import { factLine } from './activity-facts'
import { escapeHtml, openPool, sendEmail } from './email'
import { siteUrl } from './site'
import { addMailed, getMailed, getSubscribers, mayWelcome } from './subscribers'

/** Mail servers dislike many connections at once, and the function has a time limit. */
const AT_ONCE = 5
/** Leaves room for one slow group before the 60 seconds of app/api/admin/notify are over. */
const TIME_LIMIT_MS = 25_000

const { name, shortName, address: { street, postalCode, city } } = organizationInfo
const links = (token: string) => ({ page: `${siteUrl}/avsluta?token=${token}`, oneClick: `${siteUrl}/api/subscribers/unsubscribe?token=${token}` })

/** The frame of every mail to a subscriber. `body` and `why` are HTML. */
const mailPage = (title: string, body: string, why: string, unsubscribePage: string, unsubscribeText: string) =>
  `<!doctype html><html lang="sv"><meta charset="utf-8"><body style="margin:0;padding:32px 20px;background:#ffffff;color:#161616;font:17px/1.5 Arial,sans-serif">
<div style="max-width:520px;margin:0 auto">
<h1 style="margin:0 0 20px;font-size:28px;line-height:1.15">${escapeHtml(title)}</h1>
${body}
<p style="margin:0;color:#5c5c5c;font-size:14px">${why}<br>
<a href="${escapeHtml(unsubscribePage)}" style="color:#5c5c5c">${unsubscribeText}</a> · ${escapeHtml(`${street}, ${postalCode} ${city}`)}</p>
</div></body></html>`

const button = (href: string, text: string) =>
  `<p style="margin:0 0 40px"><a href="${escapeHtml(href)}" style="display:inline-block;padding:14px 22px;background:#161616;color:#ffffff;text-decoration:none;font-weight:bold">${text}</a></p>`

function activityMail(activity: Activity, unsubscribePage: string) {
  const url = `${siteUrl}/aktivitet/${encodeURIComponent(activity.id)}`
  const facts = [
    ['Dag', formatDays(activity)],
    ['Tid', formatTime(activity)],
    ['Plats', activity.location],
  ].filter(([, value]) => value)
  const known = factLine(activity).replace(/\u2060/g, '') // Some mail programs draw the mark that keeps "7–12" together as a box.
  const why = `Du får det här mejlet för att du vill veta när ${name} har nya aktiviteter.`

  return {
    subject: `Ny aktivitet: ${activity.title}`,
    text: [
      activity.title,
      [...facts.map(([label, value]) => `${label}: ${value}`), known].filter(Boolean).join('\n'),
      activity.text,
      `Läs mer: ${url}`,
      `${why}\nSluta få mejl: ${unsubscribePage}`,
    ].filter(Boolean).join('\n\n'),
    html: mailPage(
      activity.title,
      `<p style="margin:0 0 20px">${facts.map(([label, value]) => `<strong>${label}:</strong> ${escapeHtml(value)}`).join('<br>')}${known && `<br>${escapeHtml(known)}`}</p>
<p style="margin:0 0 28px">${escapeHtml(activity.text).replace(/\n/g, '<br>')}</p>
${button(url, 'Läs mer om aktiviteten')}`,
      escapeHtml(why), unsubscribePage, 'Sluta få mejl',
    ),
  }
}

/** The first mail to a new address. When it can't be sent, the person still gets the news. */
export async function sendWelcome(email: string, token: string): Promise<void> {
  if (!(await mayWelcome().catch(() => false))) return console.error('A welcome mail was skipped: too many this hour or today, or no database')
  const { page, oneClick } = links(token)
  const url = `${siteUrl}/lovaktiviteter`
  const title = 'Välkommen!'
  const news = `Vi mejlar dig när ${shortName} har en ny lovaktivitet för barn. Då får du veta dag, tid och plats.`
  const free = 'Våra lovaktiviteter är gratis, om inget annat står.'
  await sendEmail({
    to: email,
    unsubscribeUrl: oneClick,
    subject: `Välkommen! Du får mejl om lovaktiviteter från ${shortName}`,
    text: `${title}\n\n${news}\n\n${free}\n\nSe lovaktiviteterna: ${url}\n\nDu får mejlet för att din e-post skrevs på vår webbplats.\nVar det inte du? Avsluta här: ${page}`,
    html: mailPage(
      title,
      `<p style="margin:0 0 20px">${news}</p>\n<p style="margin:0 0 28px">${free}</p>\n${button(url, 'Se lovaktiviteterna')}`,
      'Du får mejlet för att din e-post skrevs på vår webbplats.', page, 'Var det inte du? Avsluta här',
    ),
  })
}

/**
 * Tells every subscriber about an activity, and skips those who already know. `left` is how many still wait, because
 * the mail server had trouble or the time ran out. Call it again to go on with them. `unsure` got it or not: the mail server
 * took the mail and went silent. They count as told, so that nobody gets it twice, and the administrator hears about them.
 */
export async function mailSubscribers(activity: Activity): Promise<{ sent: number; unsure: number; total: number; left: number }> {
  const [subscribers, mailed] = await Promise.all([getSubscribers(), getMailed(activity.id)])
  const waiting = subscribers.filter(({ token }) => !mailed.has(token))
  const stopAt = Date.now() + TIME_LIMIT_MS
  const pool = openPool()
  let sent = 0
  let unsure = 0

  try {
    for (let i = 0; i < waiting.length && Date.now() < stopAt; i += AT_ONCE) {
      const group = waiting.slice(i, i + AT_ONCE)
      const results = await Promise.all(
        group.map(({ email, token }) =>
          sendEmail({ to: email, unsubscribeUrl: links(token).oneClick, ...activityMail(activity, links(token).page) }, pool),
        ),
      )
      const took = group.filter((_, n) => results[n] === 'sent' || results[n] === 'unknown').map(({ token }) => token)
      await addMailed(activity.id, took)
      const lost = results.filter(result => result === 'unknown').length
      unsure += lost
      sent += took.length - lost
      if (results.every(result => result === 'failed' || result === 'unknown')) break // The mail server is down. Don't make everyone wait.
    }
  } finally {
    pool.close()
  }
  // A refused address still waits: the server can also refuse because of its own settings or a daily limit.
  return { sent, unsure, total: subscribers.length, left: waiting.length - sent - unsure }
}
