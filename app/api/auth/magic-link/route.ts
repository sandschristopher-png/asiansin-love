import { fail, json, readJson } from '@/lib/server/api';
import { sessionDb } from '@/lib/server/clients';
import { clientIp, verifyTurnstile } from '@/lib/turnstile';
import { safeReturnTo } from '@/lib/authRedirect';
import { normalizeEmail } from '@/lib/authCode';
import { checkBirthYear } from '@/lib/birthYear';
import { joinMode } from '@/lib/joinMode';

export const runtime = 'nodejs';

/**
 * Email sign-in, sent server-side so the bot check runs first. The email carries a 6-digit code (entered on /join and
 * checked by /api/auth/verify-code) and a link. The cookie-backed client stores the PKCE verifier in this browser, so
 * the link (opened on the same device) lands on /auth/callback with ?code= like Google sign-in.
 * The code only appears if the Supabase "Magic Link" email template includes {{ .Token }}.
 */
export async function POST(req: Request) {
  const b = await readJson<{ email?: unknown; returnTo?: unknown; turnstile?: unknown; adult?: unknown; birthYear?: unknown; mode?: unknown }>(req);
  if (!b) return fail('Invalid request.');
  // Sign in mode has no 18+ box, so it never creates an account: a new address has to join first.
  const signin = joinMode(b.mode) === 'signin';
  if (!signin && b.adult !== true) return fail('Meet in Asia is for adults 18 and over.', 400, { field: 'adult' });
  const born = signin ? null : checkBirthYear(b.birthYear, new Date());
  if (born && !born.ok) return fail(born.error, 400, { field: 'birth' });
  const email = normalizeEmail(b.email);
  if (!email) return fail('Enter a valid email address.', 400, { field: 'email' });

  const bot = await verifyTurnstile(b.turnstile, clientIp(req.headers));
  if (!bot.ok) return fail(bot.error);

  const supabase = await sessionDb();
  if (!supabase) return fail('Sign-in is not available right now.', 503);

  // The host this request came to, so the verifier cookie and the link agree (meetin.asia, a preview, or localhost).
  const origin = new URL(req.url).origin;
  const next = safeReturnTo(typeof b.returnTo === 'string' ? b.returnTo : null);
  const callback = new URL('/auth/callback', origin);
  if (next) callback.searchParams.set('next', next);
  if (signin) callback.searchParams.set('mode', 'signin');

  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: callback.toString(), shouldCreateUser: !signin } });
  // No account for this address: answer as usual, so the form does not reveal who is a member.
  if (signin && error?.code === 'otp_disabled') return json({ ok: true });
  if (error) {
    console.warn('[magic-link] send failed:', error.status, error.message);
    if (error.status === 429) return fail('Too many sign-in emails. Wait a minute and try again.', 429);
    return fail('Could not send the code. Please try again.', 500);
  }
  // Same answer whether or not the address already has an account.
  return json({ ok: true });
}
