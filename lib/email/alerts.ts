/**
 * The meetup emails, OFF unless MEETUP_EMAILS=on: a seat request, an approval, a seat that opened for someone waiting, a new
 * time and a cancellation. Members hear about all of these in the app first, and sign-in codes share the sending limit. This
 * file builds and sends one email; lib/email/send.ts decides who gets it. No imports beyond the palette, dates and support
 * address, so it is unit tested in scripts/test-email-alerts.mjs. Notes, hellos and messages never go into an email.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { fmtDate, slotTimes } from '@/lib/board/format';
import { PALETTE } from '@/lib/palette';
import { SUPPORT_EMAIL } from '@/lib/support';

export const EMAIL_TYPES = ['seat_request', 'seat_approved', 'waitlist_open', 'meetup_moved', 'meetup_cancelled'] as const;
export type EmailType = (typeof EMAIL_TYPES)[number];
export const isEmailType = (t: string): t is EmailType => (EMAIL_TYPES as readonly string[]).includes(t);

/** A Resend key alone never starts meetup emails: this second switch does. */
export const meetupEmailsOn = () => process.env.MEETUP_EMAILS === 'on' && Boolean(process.env.RESEND_API_KEY);

/** profiles.notification_prefs key. Missing means on. */
export const EMAIL_PREF = 'email_meetups';
export const SITE = 'https://meetin.asia';
const FROM = 'Meet in Asia <alerts@meetin.asia>';

/** The sending plan allows 100 emails a day, shared with sign-in codes. Alerts stop at 70 so sign-in keeps working. */
export const DAILY_TOTAL = 70;
export const DAILY_PER_MEMBER = 15;

export interface EmailMeetup {
  title: string;
  place: string;
  event_date: string;
  time_slot: string;
}

const WORDS: Record<EmailType, { subject: (t: string) => string; heading: (who: string) => string; line: string; button: string }> = {
  seat_request: { subject: (t) => `New seat request: ${t}`, heading: (who) => `${who} asked for a seat`, line: 'Read their intro card, then approve or decline from My board.', button: 'See the request' },
  seat_approved: { subject: (t) => `You have a seat: ${t}`, heading: () => 'You have a seat', line: 'The host said yes. Your meetup pass is ready.', button: 'Open your pass' },
  waitlist_open: { subject: (t) => `A seat opened: ${t}`, heading: () => 'A seat opened', line: 'You were on the waitlist. The host has your request now and will decide.', button: 'See the meetup' },
  meetup_moved: { subject: (t) => `New time: ${t}`, heading: () => 'This meetup has a new time', line: 'The host moved it. If the new time does not work, you can give up your seat or withdraw your request.', button: 'See the meetup' },
  meetup_cancelled: { subject: (t) => `Cancelled: ${t}`, heading: () => 'This meetup was cancelled', line: 'The host cancelled it, so please do not go. Other meetups are open this week.', button: 'See other meetups' },
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Signed with the member's id, so a link only ever switches its own member's emails. Null without a server secret. */
export function offToken(userId: string, secret = process.env.SUPABASE_SERVICE_ROLE_KEY): string | null {
  return secret ? createHmac('sha256', secret).update(`email-off:v1:${userId}`).digest('base64url').slice(0, 32) : null;
}

export function offTokenOk(userId: string, token: unknown, secret = process.env.SUPABASE_SERVICE_ROLE_KEY): boolean {
  const want = offToken(userId, secret);
  if (!want || typeof token !== 'string' || token.length !== want.length) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function buildEmail(type: EmailType, a: { who: string; link: string; meetup: EmailMeetup; offUrl: string }) {
  const w = WORDS[type];
  const title = oneLine(a.meetup.title);
  const when = `${fmtDate(a.meetup.event_date)}, ${slotTimes(a.meetup.time_slot)}`;
  const place = oneLine(a.meetup.place);
  const heading = w.heading(oneLine(a.who));
  const href = SITE + (a.link.startsWith('/') && !a.link.startsWith('//') ? a.link : '/me');
  const c = PALETTE;
  const html = `<!doctype html>
<html lang="en" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${esc(w.subject(title))}</title></head>
<body style="margin:0;background:${c.canvas};color:${c.ink};font-family:'Plus Jakarta Sans',-apple-system,'Segoe UI',Roboto,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${esc(`${title}, ${when}`)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;text-align:left">
<tr><td style="padding:0 4px 20px;font-size:20px;font-weight:800;letter-spacing:-0.5px">meet in asia<span style="color:${c.accent}">.</span></td></tr>
<tr><td style="background:${c.card};border:1px solid ${c.line};border-radius:12px;padding:28px 24px">
<h1 style="margin:0 0 8px;font-size:22px;line-height:1.3">${esc(heading)}</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.5;color:${c.muted}">${esc(w.line)}</p>
<p style="margin:0 0 24px;padding:14px 16px;background:${c.band};border-radius:8px;font-size:15px;line-height:1.6"><strong>${esc(title)}</strong><br>${esc(when)}<br>${esc(place)}</p>
<a href="${esc(href)}" style="display:inline-block;background:${c.mint};color:${c.ink};font-size:16px;font-weight:600;text-decoration:none;padding:13px 22px;border-radius:999px">${w.button}</a>
</td></tr>
<tr><td style="padding:20px 4px;font-size:13px;line-height:1.6;color:${c.muted}">You got this because you host or asked to join a meetup on Meet in Asia.<br><a href="${esc(a.offUrl)}" style="color:${c.accent}">Turn off meetup emails</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = [heading, w.line, '', title, when, place, '', `${w.button}: ${href}`, '', 'You got this because you host or asked to join a meetup on Meet in Asia.', `Turn off meetup emails: ${a.offUrl}`].join('\n');
  return { subject: w.subject(title), html, text };
}

export type SendResult = 'sent' | 'off' | 'failed';

/**
 * One email through Resend. Tries three times on a timeout, a rate limit or a server error; the same key on every try means
 * it is never delivered twice. Without RESEND_API_KEY nothing is sent. Logs never hold an address.
 */
export async function sendEmail(
  to: string,
  key: string,
  mail: { subject: string; html: string; text: string; offUrl: string },
  deps: { apiKey?: string; fetchImpl?: typeof fetch; wait?: (ms: number) => Promise<unknown> } = {},
): Promise<SendResult> {
  const apiKey = deps.apiKey ?? process.env.RESEND_API_KEY;
  if (!apiKey) return 'off';
  const post = deps.fetchImpl ?? fetch;
  const wait = deps.wait ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const body = JSON.stringify({
    from: process.env.EMAIL_FROM || FROM,
    to: [to],
    reply_to: SUPPORT_EMAIL,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    headers: { 'List-Unsubscribe': `<${mail.offUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  });
  let last = '';
  for (const pause of [0, 800, 2500]) {
    if (pause) await wait(pause);
    try {
      const res = await post('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
        body,
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) return 'sent';
      last = String(res.status);
      if (res.status !== 429 && res.status < 500) break;
    } catch {
      last = 'no answer';
    }
  }
  console.warn('[email] not sent:', last);
  return 'failed';
}
