import { organizationInfo } from '@/config/content'
import { formatDays, formatTime, type Activity } from './activities'
import { escapeHtml, sendEmail } from './email'
import { siteUrl } from './site'
import { getSubscribers } from './subscribers'

/** Mail servers dislike many connections at once, and the function has a time limit. */
const AT_ONCE = 5

function activityMail(activity: Activity, unsubscribePage: string) {
  const url = `${siteUrl}/aktivitet/${encodeURIComponent(activity.id)}`
  const facts = [
    ['Dag', formatDays(activity)],
    ['Tid', formatTime(activity)],
    ['Plats', activity.location],
  ].filter(([, value]) => value)
  const { name, address } = organizationInfo

  return {
    subject: `Ny aktivitet: ${activity.title}`,
    text: [
      activity.title,
      facts.map(([label, value]) => `${label}: ${value}`).join('\n'),
      activity.text,
      `Läs mer: ${url}`,
      `Du får det här mejlet för att du vill veta när ${name} har nya aktiviteter.\nSluta få mejl: ${unsubscribePage}`,
    ].filter(Boolean).join('\n\n'),
    html: `<!doctype html><html lang="sv"><meta charset="utf-8"><body style="margin:0;padding:32px 20px;background:#ffffff;color:#161616;font:17px/1.5 Arial,sans-serif">
<div style="max-width:520px;margin:0 auto">
<h1 style="margin:0 0 20px;font-size:28px;line-height:1.15">${escapeHtml(activity.title)}</h1>
<p style="margin:0 0 20px">${facts.map(([label, value]) => `<strong>${label}:</strong> ${escapeHtml(value)}`).join('<br>')}</p>
<p style="margin:0 0 28px">${escapeHtml(activity.text).replace(/\n/g, '<br>')}</p>
<p style="margin:0 0 40px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 22px;background:#161616;color:#ffffff;text-decoration:none;font-weight:bold">Läs mer om aktiviteten</a></p>
<p style="margin:0;color:#5c5c5c;font-size:14px">Du får det här mejlet för att du vill veta när ${escapeHtml(name)} har nya aktiviteter.<br>
<a href="${escapeHtml(unsubscribePage)}" style="color:#5c5c5c">Sluta få mejl</a> · ${escapeHtml(address.fullAddress)}</p>
</div></body></html>`,
  }
}

/** Tells every subscriber about an activity. */
export async function mailSubscribers(activity: Activity): Promise<{ sent: number; total: number }> {
  const subscribers = await getSubscribers()
  let sent = 0
  for (let i = 0; i < subscribers.length; i += AT_ONCE) {
    const results = await Promise.all(
      subscribers.slice(i, i + AT_ONCE).map(({ email, token }) =>
        sendEmail({
          to: email,
          unsubscribeUrl: `${siteUrl}/api/subscribers/unsubscribe?token=${token}`,
          ...activityMail(activity, `${siteUrl}/avsluta?token=${token}`),
        }),
      ),
    )
    sent += results.filter(Boolean).length
  }
  return { sent, total: subscribers.length }
}
