import { fail, json, readJson } from '@/lib/server/api';
import { sessionDb } from '@/lib/server/clients';
import { clientIp, verifyTurnstile } from '@/lib/turnstile';
import { safeReturnTo } from '@/lib/authRedirect';

export const runtime = 'nodejs';

/**
 * Email sign-in link, sent server-side so the bot check runs first. The cookie-backed client stores the PKCE verifier
 * in this browser, so the link (opened on the same device) lands on /auth/callback with ?code= like Google sign-in.
 */
export async function POST(req: Request) {
  const b = await readJson<{ email?: unknown; returnTo?: unknown; turnstile?: unknown; adult?: unknown }>(req);
  if (!b) return fail('Invalid request.');
  if (b.adult !== true) return fail('Meet in Asia is for adults 18 and over.');
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return fail('Enter a valid email address.');

  const bot = await verifyTurnstile(b.turnstile, clientIp(req.headers));
  if (!bot.ok) return fail(bot.error);

  const supabase = await sessionDb();
  if (!supabase) return fail('Sign-in is not available right now.', 503);

  // The host this request came to, so the verifier cookie and the link agree (meetin.asia, a preview, or localhost).
  const origin = new URL(req.url).origin;
  const next = safeReturnTo(typeof b.returnTo === 'string' ? b.returnTo : null);
  const redirect = `${origin}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ''}`;

  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect, shouldCreateUser: true } });
  if (error) {
    console.warn('[magic-link] send failed:', error.status, error.message);
    if (error.status === 429) return fail('Too many sign-in emails. Wait a minute and try again.', 429);
    return fail('Could not send the link. Please try again.', 500);
  }
  // Same answer whether or not the address already has an account.
  return json({ ok: true });
}
