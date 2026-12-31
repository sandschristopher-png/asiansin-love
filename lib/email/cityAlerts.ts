import { createHmac, timingSafeEqual } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { fmtDate, slotTimes } from '@/lib/board/format';
import { SITE, meetupEmailsOn, sendEmail, type EmailMeetup } from '@/lib/email/alerts';
import { cityName, type CitySlug } from '@/lib/markets';
import { PALETTE } from '@/lib/palette';

const MAX_RECIPIENTS_PER_POST = 25;
const SUBSCRIBER_COOLDOWN_MS = 24 * 60 * 60 * 1000;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Signed token for one (city, email) alert subscription so an off link only changes that exact row. */
export function cityAlertOffToken(city: string, email: string, secret = process.env.SUPABASE_SERVICE_ROLE_KEY): string | null {
  return secret ? createHmac('sha256', secret).update(`city-alert-off:v1:${city}:${email.toLowerCase()}`).digest('base64url').slice(0, 32) : null;
}

export function cityAlertOffTokenOk(city: string, email: string, token: unknown, secret = process.env.SUPABASE_SERVICE_ROLE_KEY): boolean {
  const want = cityAlertOffToken(city, email, secret);
  if (!want || typeof token !== 'string' || token.length !== want.length) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function buildCityAlertEmail(a: {
  cityLabel: string;
  meetup: EmailMeetup & { ladies_only?: boolean };
  link: string;
  offUrl: string;
}) {
  const title = oneLine(a.meetup.title);
  const when = `${fmtDate(a.meetup.event_date)}, ${slotTimes(a.meetup.time_slot)}`;
  const place = oneLine(a.meetup.place);
  const noteLine = a.meetup.ladies_only ? 'Ladies only. Public spot, host approves every seat.' : 'Public spot, host approves every seat.';
  const heading = `New meetup in ${oneLine(a.cityLabel)}`;
  const subject = `New meetup in ${oneLine(a.cityLabel)}: ${title}`;
  const href = SITE + (a.link.startsWith('/') && !a.link.startsWith('//') ? a.link : '/meetups');
  const c = PALETTE;

  const html = `<!doctype html>
<html lang="en" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;background:${c.canvas};color:${c.ink};font-family:'Plus Jakarta Sans',-apple-system,'Segoe UI',Roboto,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${esc(`${title}, ${when}`)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;text-align:left">
<tr><td style="padding:0 4px 20px;font-size:20px;font-weight:800;letter-spacing:-0.5px">meet in asia<span style="color:${c.accent}">.</span></td></tr>
<tr><td style="background:${c.card};border:1px solid ${c.line};border-radius:12px;padding:28px 24px">
<h1 style="margin:0 0 8px;font-size:22px;line-height:1.3">${esc(heading)}</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.5;color:${c.muted}">${esc(noteLine)}</p>
<p style="margin:0 0 24px;padding:14px 16px;background:${c.band};border-radius:8px;font-size:15px;line-height:1.6"><strong>${esc(title)}</strong><br>${esc(when)}<br>${esc(place)}</p>
<a href="${esc(href)}" style="display:inline-block;background:${c.mint};color:${c.ink};font-size:16px;font-weight:600;text-decoration:none;padding:13px 22px;border-radius:999px">See the meetup</a>
</td></tr>
<tr><td style="padding:20px 4px;font-size:13px;line-height:1.6;color:${c.muted}">You asked to be notified when a meetup is posted in ${esc(a.cityLabel)}.<br><a href="${esc(a.offUrl)}" style="color:${c.accent}">Turn off city alerts</a></td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    heading,
    noteLine,
    '',
    title,
    when,
    place,
    '',
    `See the meetup: ${href}`,
    '',
    `You asked to be notified when a meetup is posted in ${oneLine(a.cityLabel)}.`,
    `Turn off city alerts: ${a.offUrl}`,
  ].join('\n');

  return { subject, html, text };
}

/**
 * Best-effort email heads-up to subscribers waiting on a city board when a new meetup is posted.
 * Never throws; respects MEETUP_EMAILS=on, skips the host's own email, and throttles each subscriber to once per 24h.
 */
export async function notifyCitySubscribers(
  db: SupabaseClient,
  a: {
    city: CitySlug;
    tableId: string;
    hostEmail?: string | null;
    meetup: EmailMeetup & { ladies_only?: boolean };
  },
): Promise<void> {
  try {
    if (!meetupEmailsOn()) return;
    const cutoff = new Date(Date.now() - SUBSCRIBER_COOLDOWN_MS).toISOString();
    const { data, error } = await db
      .from('city_alerts')
      .select('id, email')
      .eq('city', a.city)
      .eq('active', true)
      .or(`last_sent_at.is.null,last_sent_at.lt.${cutoff}`)
      .order('created_at', { ascending: true })
      .limit(MAX_RECIPIENTS_PER_POST);
    if (error || !data?.length) return;

    const hostLower = a.hostEmail?.trim().toLowerCase() ?? null;
    const label = cityName(a.city);
    const link = `/meetups/${a.tableId}`;
    const sentIds: string[] = [];

    for (const row of data as { id: string; email: string }[]) {
      const email = row.email.trim().toLowerCase();
      if (hostLower && email === hostLower) continue;
      const tok = cityAlertOffToken(a.city, email);
      if (!tok) continue;
      const offUrl = `${SITE}/api/city-alerts/off?c=${encodeURIComponent(a.city)}&e=${encodeURIComponent(email)}&t=${encodeURIComponent(tok)}`;
      const mail = buildCityAlertEmail({ cityLabel: label, meetup: a.meetup, link, offUrl });
      const res = await sendEmail(email, `city-alert/${a.tableId}/${row.id}`, { ...mail, offUrl });
      if (res === 'sent') sentIds.push(row.id);
    }

    if (sentIds.length > 0) {
      await db.from('city_alerts').update({ last_sent_at: new Date().toISOString() }).in('id', sentIds);
    }
  } catch (err) {
    console.warn('[city alerts] failed:', err instanceof Error ? err.message : 'unknown');
  }
}
