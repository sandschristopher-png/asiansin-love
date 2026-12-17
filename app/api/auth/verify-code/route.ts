import { fail, json, readJson } from '@/lib/server/api';
import { sessionDb } from '@/lib/server/clients';
import { safeReturnTo } from '@/lib/authRedirect';
import { normalizeEmail, normalizeEmailCode } from '@/lib/authCode';

export const runtime = 'nodejs';

/**
 * Second step of email sign-in: the 6-digit code from the email (sent by /api/auth/magic-link). The cookie-backed client
 * stores the session on success. Supabase Auth limits verification attempts and expires the code, so a wrong or old
 * code just asks for a new one. The link in the same email still works through /auth/callback.
 */
export async function POST(req: Request) {
  const b = await readJson<{ email?: unknown; code?: unknown; returnTo?: unknown }>(req);
  if (!b) return fail('Invalid request.');
  const email = normalizeEmail(b.email);
  if (!email) return fail('Enter a valid email address.');
  const token = normalizeEmailCode(b.code);
  if (!token) return fail('Enter the 6-digit code from the email.');

  const supabase = await sessionDb();
  if (!supabase) return fail('Sign-in is not available right now.', 503);

  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
  if (error) {
    if (error.status === 429) return fail('Too many tries. Wait a minute, then send a new code.', 429);
    return fail('That code is not right or has expired. Check the latest email or send a new code.', 400);
  }
  return json({ ok: true, next: safeReturnTo(typeof b.returnTo === 'string' ? b.returnTo : null) || '/me' });
}
