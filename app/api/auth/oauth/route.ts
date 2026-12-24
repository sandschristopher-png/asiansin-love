import { fail, json, readJson } from '@/lib/server/api';
import { sessionDb } from '@/lib/server/clients';
import { safeReturnTo } from '@/lib/authRedirect';
import { NATIVE_AUTH_REDIRECT } from '@/lib/nativeAuth';
import { joinMode } from '@/lib/joinMode';

/** Starts Google or LINE sign-in and answers with the provider's address. The one-time check stays in an HttpOnly cookie. */
export async function POST(req: Request) {
  const b = await readJson<{ provider?: unknown; returnTo?: unknown; mode?: unknown; native?: unknown }>(req);
  if (b?.provider !== 'google' && b?.provider !== 'line') return fail('Invalid request.');
  const supabase = await sessionDb();
  if (!supabase) return fail('Sign-in is not available right now.', 503);

  const callback = new URL('/auth/callback', new URL(req.url).origin);
  const next = safeReturnTo(typeof b.returnTo === 'string' ? b.returnTo : null);
  if (next) callback.searchParams.set('next', next);
  if (joinMode(b.mode) === 'signin') callback.searchParams.set('mode', 'signin');

  const { data, error } = await supabase.auth.signInWithOAuth({
    // LINE is a custom OIDC provider in Supabase ("custom:line").
    provider: b.provider === 'line' ? 'custom:line' : 'google',
    options: { redirectTo: b.native === true ? NATIVE_AUTH_REDIRECT : callback.toString(), skipBrowserRedirect: true },
  });
  if (error || !data.url) return fail('Could not start sign-in.', 502);
  return json({ url: data.url });
}
