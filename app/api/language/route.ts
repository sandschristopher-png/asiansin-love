import { userAgent } from 'next/server';
import { currentUser, serviceDb } from '@/lib/server/clients';
import { fail, json, readJson, requireMember } from '@/lib/server/api';
import { isSiteLocale, offerFor } from '@/lib/i18n/site';

/** Crawlers beyond the ones Next knows by name. */
const BOT = /bot\b|crawl|spider|slurp|preview|lighthouse|headless/i;

/**
 * Asked once by a browser with no saved language: a member's own setting, else the language to offer in the banner.
 * Nothing is stored and no page is redirected. Crawlers are never offered anything, so they read the English page.
 */
export async function GET(req: Request) {
  if (userAgent(req).isBot || BOT.test(req.headers.get('user-agent') ?? '')) return json({});
  const user = await currentUser();
  if (user) {
    const { data } = (await serviceDb()?.from('profiles').select('preferred_language').eq('id', user.id).maybeSingle()) ?? {};
    if (isSiteLocale(data?.preferred_language)) return json({ saved: data.preferred_language });
  }
  return json({ offer: offerFor(req.headers.get('accept-language'), req.headers.get('x-vercel-ip-country')) });
}

/** A signed-in member picked a language, or kept English. */
export async function POST(req: Request) {
  const locale = (await readJson<{ locale?: unknown }>(req))?.locale;
  if (!isSiteLocale(locale)) return fail('Invalid request.');
  const auth = await requireMember();
  if (auth instanceof Response) return auth;
  const { error } = await auth.db.from('profiles').update({ preferred_language: locale }).eq('id', auth.user.id);
  return error ? fail('Something went wrong. Please try again.', 500) : json({ ok: true });
}
