import { createHmac, timingSafeEqual } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { fmtDate, slotTimes } from '@/lib/board/format';
import { SITE, meetupEmailsOn, sendEmail, type EmailMeetup } from '@/lib/email/alerts';
import { cityName, getMarket, type CitySlug } from '@/lib/markets';
import { PALETTE } from '@/lib/palette';

const MAX_RECIPIENTS_PER_POST = 25;
const SUBSCRIBER_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const DISTRICT_COOLDOWN_MS = 15 * 60 * 1000;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const DISTRICT_ALIASES: Record<string, readonly string[]> = {
  bgc: ['bonifacio global city', 'high street'],
  'toul tom poung': ['tuol tom poung', 'russian market'],
  'old city': ['tha phae', 'old town'],
};

function districtTerms(district: string): string[] {
  const parts = district
    .split('/')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  const out = new Set<string>(parts);
  for (const p of parts) {
    for (const alias of DISTRICT_ALIASES[p] ?? []) out.add(alias);
  }
  return [...out];
}

function placeMentionsDistrict(district: string, place: string): boolean {
  const text = place.trim().toLowerCase();
  if (!text) return false;
  return districtTerms(district).some((term) => new RegExp(`(?<![a-z0-9])${escapeRe(term)}(?![a-z0-9])`, 'i').test(text));
}

/** True when a meetup matches a watched neighborhood/district in `city`. */
export function districtMatchesMeetup(
  city: CitySlug,
  district: string,
  place: string,
  hostDistrict?: string | null,
): boolean {
  const clean = district.trim();
  if (!clean || clean.toLowerCase() === 'other') return false;
  if (placeMentionsDistrict(clean, place)) return true;
  if (!hostDistrict || hostDistrict.trim().toLowerCase() !== clean.toLowerCase()) return false;
  const others = (getMarket(city)?.districts ?? []).filter(
    (d) => d.toLowerCase() !== 'other' && d.toLowerCase() !== clean.toLowerCase(),
  );
  return !others.some((other) => placeMentionsDistrict(other, place));
}

/** Signed token for one (city, email, optional district) alert row so an off link only changes that exact row. */
export function cityAlertOffToken(
  city: string,
  email: string,
  secret = process.env.SUPABASE_SERVICE_ROLE_KEY,
  district?: string | null,
): string | null {
  if (!secret) return null;
  const scope = district ? `city-alert-off:v1:${city}:${email.toLowerCase()}:${district}` : `city-alert-off:v1:${city}:${email.toLowerCase()}`;
  return createHmac('sha256', secret).update(scope).digest('base64url').slice(0, 32);
}

export function cityAlertOffTokenOk(
  city: string,
  email: string,
  token: unknown,
  secret = process.env.SUPABASE_SERVICE_ROLE_KEY,
  district?: string | null,
): boolean {
  const want = cityAlertOffToken(city, email, secret, district);
  if (!want || typeof token !== 'string' || token.length !== want.length) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function buildCityAlertEmail(a: {
  cityLabel: string;
  districtLabel?: string | null;
  meetup: EmailMeetup & { ladies_only?: boolean };
  link: string;
  offUrl: string;
}) {
  const title = oneLine(a.meetup.title);
  const when = `${fmtDate(a.meetup.event_date)}, ${slotTimes(a.meetup.time_slot)}`;
  const place = oneLine(a.meetup.place);
  const whereLabel = a.districtLabel ? `${oneLine(a.districtLabel)}, ${oneLine(a.cityLabel)}` : oneLine(a.cityLabel);
  const noteLine = a.meetup.ladies_only ? 'Ladies only. Public spot, host approves every seat.' : 'Public spot, host approves every seat.';
  const heading = `New meetup in ${whereLabel}`;
  const subject = `New meetup in ${whereLabel}: ${title}`;
  const offLabel = a.districtLabel ? 'Turn off district alerts' : 'Turn off city alerts';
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
<tr><td style="padding:20px 4px;font-size:13px;line-height:1.6;color:${c.muted}">You asked to be notified when a meetup is posted in ${esc(whereLabel)}.<br><a href="${esc(a.offUrl)}" style="color:${c.accent}">${esc(offLabel)}</a></td></tr>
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
    `You asked to be notified when a meetup is posted in ${whereLabel}.`,
    `${offLabel}: ${a.offUrl}`,
  ].join('\n');

  return { subject, html, text };
}

/**
 * Best-effort email heads-up to subscribers waiting on a city board (or Local Pass instant district alerts) when a new
 * public meetup is posted. Never throws, skips private invite-only meetups, skips the host's own email, and deduplicates
 * recipients who watch both a district and the whole city.
 */
export async function notifyCitySubscribers(
  db: SupabaseClient,
  a: {
    city: CitySlug;
    tableId: string;
    hostEmail?: string | null;
    hostDistrict?: string | null;
    isPrivate?: boolean;
    meetup: EmailMeetup & { ladies_only?: boolean };
  },
): Promise<void> {
  try {
    if (a.isPrivate || !meetupEmailsOn()) return;
    const now = Date.now();
    const cityCutoff = now - SUBSCRIBER_COOLDOWN_MS;
    const districtCutoff = now - DISTRICT_COOLDOWN_MS;
    const { data, error } = await db
      .from('city_alerts')
      .select('id, email, district, last_sent_at')
      .eq('city', a.city)
      .eq('active', true)
      .order('created_at', { ascending: true })
      .limit(200);
    if (error || !data?.length) return;

    const hostLower = a.hostEmail?.trim().toLowerCase() ?? null;
    const rows = data as { id: string; email: string; district: string | null; last_sent_at: string | null }[];
    const eligible = rows.filter((row) => {
      const email = row.email.trim().toLowerCase();
      if (hostLower && email === hostLower) return false;
      const lastMs = row.last_sent_at ? Date.parse(row.last_sent_at) : 0;
      if (row.district) {
        if (lastMs && lastMs >= districtCutoff) return false;
        return districtMatchesMeetup(a.city, row.district, a.meetup.place, a.hostDistrict);
      }
      return !lastMs || lastMs < cityCutoff;
    });

    // Prefer district alerts first so a member watching both their district and the whole city gets one instant email.
    eligible.sort((x, y) => Number(Boolean(y.district)) - Number(Boolean(x.district)));

    const seenEmails = new Set<string>();
    const targets: typeof eligible = [];
    for (const row of eligible) {
      const email = row.email.trim().toLowerCase();
      if (seenEmails.has(email)) continue;
      seenEmails.add(email);
      targets.push(row);
      if (targets.length >= MAX_RECIPIENTS_PER_POST) break;
    }

    const label = cityName(a.city);
    const link = `/meetups/${a.tableId}`;
    const sentIds: string[] = [];

    for (const row of targets) {
      const email = row.email.trim().toLowerCase();
      const tok = cityAlertOffToken(a.city, email, undefined, row.district);
      if (!tok) continue;
      const districtQuery = row.district ? `&d=${encodeURIComponent(row.district)}` : '';
      const offUrl = `${SITE}/api/city-alerts/off?c=${encodeURIComponent(a.city)}&e=${encodeURIComponent(email)}${districtQuery}&t=${encodeURIComponent(tok)}`;
      const mail = buildCityAlertEmail({
        cityLabel: label,
        districtLabel: row.district,
        meetup: a.meetup,
        link,
        offUrl,
      });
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
