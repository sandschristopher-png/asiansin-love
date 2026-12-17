/**
 * Cloudflare Turnstile verification for sign-up (magic link) and for posting tables, Intro Cards and "Say hi" intros.
 *
 * Verification is skipped ONLY when both keys are unset AND NODE_ENV is not 'production' (local development). In
 * production a missing secret fails closed: every protected post is refused until TURNSTILE_SECRET_KEY is set.
 */

export type TurnstileResult = { ok: true; skipped: boolean } | { ok: false; error: string };

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export function turnstileMode(env: Record<string, string | undefined> = process.env): 'enforced' | 'dev-skip' | 'misconfigured' {
  const site = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const secret = env.TURNSTILE_SECRET_KEY;
  if (secret && site) return 'enforced';
  if (!secret && !site && env.NODE_ENV !== 'production') return 'dev-skip';
  return 'misconfigured';
}

export async function verifyTurnstile(token: unknown, ip: string | null, env: Record<string, string | undefined> = process.env): Promise<TurnstileResult> {
  const mode = turnstileMode(env);
  if (mode === 'dev-skip') return { ok: true, skipped: true };
  if (mode === 'misconfigured') return { ok: false, error: 'Bot check is not configured.' };
  if (typeof token !== 'string' || token.length < 10 || token.length > 4096) return { ok: false, error: 'Please complete the bot check.' };
  try {
    const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY as string, response: token });
    if (ip) body.set('remoteip', ip);
    const res = await fetch(VERIFY_URL, { method: 'POST', body, cache: 'no-store' });
    const json = (await res.json()) as { success?: boolean };
    return json.success ? { ok: true, skipped: false } : { ok: false, error: 'Bot check failed. Please try again.' };
  } catch {
    return { ok: false, error: 'Bot check could not be reached. Please try again.' };
  }
}

export function clientIp(headers: Headers): string | null {
  return headers.get('cf-connecting-ip') || headers.get('x-real-ip') || headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
}
