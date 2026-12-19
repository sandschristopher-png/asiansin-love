import crypto from 'node:crypto';

/**
 * Form bot protection for sign-up (/api/auth/magic-link), Intro Cards (/api/intro), meetups (/api/tables), and Say hi (/api/say-hi).
 *
 * Modes:
 * - 'enforced': Cloudflare Turnstile when both NEXT_PUBLIC_TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY are set.
 * - 'misconfigured': Only one of the two Turnstile keys is set, or production has no server signing secret at all.
 * - 'builtin': Self-hosted HMAC + SHA-256 proof-of-work + single-use nonce check on Vercel/Supabase
 *   (uses BOT_CHECK_SECRET, ADMIN_ACTION_SECRET, or SUPABASE_SERVICE_ROLE_KEY automatically with zero external accounts).
 * - 'dev-skip': Local non-production development when neither Turnstile keys nor server secrets are set.
 */

export type TurnstileResult = { ok: true; skipped: boolean } | { ok: false; error: string };
export type BotCheckMode = 'enforced' | 'builtin' | 'dev-skip' | 'misconfigured';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const DIFFICULTY_BITS = 8;
const ACCEPTED_BITS = [8, 10] as const;
const CLOCK_SKEW_TOLERANCE_MS = 30 * 1000;
const MAX_AGE_MS = 2 * 60 * 60 * 1000;
const MAX_USED_NONCES = 4096;

const usedNonces = new Map<string, number>();

function signingSecret(env: Record<string, string | undefined>): string | null {
  const raw = env.BOT_CHECK_SECRET || env.ADMIN_ACTION_SECRET || env.SUPABASE_SERVICE_ROLE_KEY || '';
  return raw.length >= 16 ? raw : null;
}

export function turnstileMode(env: Record<string, string | undefined> = process.env): BotCheckMode {
  const site = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const secret = env.TURNSTILE_SECRET_KEY;
  if (secret && site) return 'enforced';
  if (Boolean(secret) !== Boolean(site)) return 'misconfigured';
  if (signingSecret(env)) return 'builtin';
  if (env.NODE_ENV !== 'production') return 'dev-skip';
  return 'misconfigured';
}

function hashIpTag(ip: string | null, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`ip:${ip || 'none'}`)
    .digest('hex')
    .slice(0, 16);
}

function signChallenge(ts: number, nonce: string, ipHash: string, bits: number, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`bot-v1:${ts}.${nonce}.${ipHash}.${bits}`)
    .digest('hex')
    .slice(0, 32);
}

export function hasLeadingZeroBits(digest: Uint8Array, bits: number): boolean {
  let remaining = bits;
  for (let i = 0; i < digest.length && remaining > 0; i++) {
    if (remaining >= 8) {
      if (digest[i] !== 0) return false;
      remaining -= 8;
    } else {
      const mask = 0xff << (8 - remaining);
      if ((digest[i] & mask) !== 0) return false;
      remaining = 0;
    }
  }
  return true;
}

export function issueBotChallenge(
  ip: string | null,
  env: Record<string, string | undefined> = process.env,
  now = Date.now(),
): { mode: 'builtin'; ts: number; nonce: string; ipHash: string; bits: number; sig: string } | { mode: 'dev-skip' } | { mode: 'enforced' } | { mode: 'misconfigured' } {
  const mode = turnstileMode(env);
  if (mode !== 'builtin') return { mode };
  const secret = signingSecret(env)!;
  const nonce = crypto.randomBytes(12).toString('hex');
  const ipHash = hashIpTag(ip, secret);
  const sig = signChallenge(now, nonce, ipHash, DIFFICULTY_BITS, secret);
  return { mode: 'builtin', ts: now, nonce, ipHash, bits: DIFFICULTY_BITS, sig };
}

function pruneNonces(now: number) {
  for (const [k, exp] of usedNonces) {
    if (exp <= now) usedNonces.delete(k);
  }
  while (usedNonces.size > MAX_USED_NONCES) {
    const oldest = usedNonces.keys().next().value;
    if (!oldest) break;
    usedNonces.delete(oldest);
  }
}

function verifyBuiltinToken(
  token: unknown,
  env: Record<string, string | undefined>,
  now = Date.now(),
): TurnstileResult {
  const secret = signingSecret(env);
  if (!secret) return { ok: false, error: 'Bot check is not configured.' };
  if (typeof token !== 'string' || !token.startsWith('v1.') || token.length > 256) {
    return { ok: false, error: 'Please try submitting again.' };
  }
  const parts = token.split('.');
  if (parts.length !== 6) return { ok: false, error: 'Please try submitting again.' };
  const [, tsRaw, nonce, ipHash, counterRaw, sig] = parts;
  if (!/^\d{13}$/.test(tsRaw) || !/^[0-9a-f]{24}$/.test(nonce) || !/^[0-9a-f]{16}$/.test(ipHash) || !/^\d{1,8}$/.test(counterRaw) || !/^[0-9a-f]{32}$/.test(sig)) {
    return { ok: false, error: 'Please try submitting again.' };
  }

  const ts = Number(tsRaw);
  const age = now - ts;
  if (!Number.isFinite(age) || age < -CLOCK_SKEW_TOLERANCE_MS || age > MAX_AGE_MS) {
    return { ok: false, error: 'Session refreshed. Please tap post once more.' };
  }

  // Match the server HMAC across current (8-bit) and rollout (10-bit) challenges without breaking
  // dual-stack IPv6/IPv4 or mobile CGNAT users whose egress IP changes between challenge GET and form POST.
  const sigBuf = Buffer.from(sig, 'utf8');
  let matchedBits: number | null = null;
  for (const bits of ACCEPTED_BITS) {
    const expectedSig = signChallenge(ts, nonce, ipHash, bits, secret);
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)) {
      matchedBits = bits;
      break;
    }
  }
  if (matchedBits === null) {
    return { ok: false, error: 'Verification expired. Please tap post once more.' };
  }

  const digest = crypto.createHash('sha256').update(`${ts}.${nonce}.${ipHash}.${counterRaw}`).digest();
  if (!hasLeadingZeroBits(digest, matchedBits)) {
    return { ok: false, error: 'Verification failed. Please try again.' };
  }

  pruneNonces(now);
  if (usedNonces.has(nonce)) {
    return { ok: false, error: 'Please tap post once more.' };
  }
  usedNonces.set(nonce, ts + MAX_AGE_MS);

  return { ok: true, skipped: false };
}

export async function verifyTurnstile(
  token: unknown,
  ip: string | null,
  env: Record<string, string | undefined> = process.env,
): Promise<TurnstileResult> {
  const mode = turnstileMode(env);
  if (mode === 'dev-skip') return { ok: true, skipped: true };
  if (mode === 'misconfigured') return { ok: false, error: 'Bot check is not configured.' };
  if (mode === 'builtin') return verifyBuiltinToken(token, env);

  if (typeof token !== 'string' || token.length < 10 || token.length > 4096) {
    return { ok: false, error: 'Please complete the bot check.' };
  }
  try {
    const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY as string, response: token });
    if (ip) body.set('remoteip', ip);
    const res = await fetch(VERIFY_URL, { method: 'POST', body, cache: 'no-store', signal: AbortSignal.timeout(5000) });
    const json = (await res.json()) as { success?: boolean };
    return json.success ? { ok: true, skipped: false } : { ok: false, error: 'Bot check failed. Please try again.' };
  } catch {
    return { ok: false, error: 'Bot check could not be reached. Please try again.' };
  }
}

export function clientIp(headers: Headers): string | null {
  return headers.get('cf-connecting-ip') || headers.get('x-real-ip') || headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
}
