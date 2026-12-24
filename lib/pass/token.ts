/**
 * Rotating 60-second check-in codes for the Meetup Pass.
 *
 * Each participant's phone shows a code = HMAC-SHA256(PASS_TOKEN_SECRET, "<passId>:<userId>:<bucket>"), where bucket is
 * the 60-second window number. The other participant scans the QR (a link to /pass/<id>?code=...) or types the code; the
 * server recomputes the code for every OTHER participant of that pass for the current and the previous window (so a code
 * that rotated mid-scan still works) and compares in constant time. The secret never leaves the server, so a code cannot
 * be produced on a device, and a screenshot stops working within about two minutes.
 *
 * Secret handling: PASS_TOKEN_SECRET is required in production and there is NO hardcoded fallback: without it the
 * check-in fails closed, and instrumentation.ts reports it in the log when the server starts. Outside production a random secret is generated per server process (so local dev works and
 * nothing guessable is ever used).
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const BUCKET_SECONDS = 60;
export const CODE_LENGTH = 6;
/** No 0/O, 1/I/L: easy to read aloud and type. */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const SECRET_MIN = 32;

let devSecret: string | null = null;

export class PassSecretMissingError extends Error {
  constructor(problem: string) {
    super(`PASS_TOKEN_SECRET ${problem}. Meetup check-in is off until it is set to at least ${SECRET_MIN} characters and the site is redeployed.`);
    this.name = 'PassSecretMissingError';
  }
}

/** The signing secret. Throws in production when unset, blank or too short (fail closed), and says so in the server log. The value is never logged. */
export function passSecret(env: Record<string, string | undefined> = process.env): string {
  const s = env.PASS_TOKEN_SECRET;
  const length = s?.trim().length ?? 0;
  if (s && length >= SECRET_MIN) return s;
  if (env.NODE_ENV === 'production') {
    const err = new PassSecretMissingError(length === 0 ? 'is not set' : `is shorter than ${SECRET_MIN} characters`);
    console.error('[check-in]', err.message);
    throw err;
  }
  if (!devSecret) devSecret = randomBytes(32).toString('hex');
  return devSecret;
}

export function bucketAt(ms: number): number {
  return Math.floor(ms / 1000 / BUCKET_SECONDS);
}

/** Milliseconds until the code shown now rotates. */
export function msUntilRotation(ms: number): number {
  return (bucketAt(ms) + 1) * BUCKET_SECONDS * 1000 - ms;
}

export function codeFor(secret: string, passId: string, userId: string, bucket: number): string {
  const mac = createHmac('sha256', secret).update(`${passId}:${userId}:${bucket}`).digest();
  let out = '';
  for (let i = 0; i < CODE_LENGTH; i++) out += CODE_ALPHABET[mac[i] % CODE_ALPHABET.length];
  return out;
}

/** Upper-cases, drops spaces and dashes; anything else outside the alphabet makes it invalid. */
export function normalizeCode(raw: unknown): string | null {
  const s = String(raw ?? '').toUpperCase().replace(/[\s-]/g, '');
  if (s.length !== CODE_LENGTH) return null;
  for (const ch of s) if (!CODE_ALPHABET.includes(ch)) return null;
  return s;
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Which participant's phone showed this code, or null. `candidates` are the pass's other participants (never the
 * scanner). Accepts the current window and the previous one only.
 */
export function verifyCode(
  secret: string,
  passId: string,
  candidates: readonly string[],
  rawCode: unknown,
  nowMs: number
): string | null {
  const code = normalizeCode(rawCode);
  if (!code) return null;
  const b = bucketAt(nowMs);
  let match: string | null = null;
  for (const userId of candidates) {
    for (const bucket of [b, b - 1]) {
      // No early exit: every candidate is checked so timing does not reveal who matched.
      if (same(codeFor(secret, passId, userId, bucket), code) && !match) match = userId;
    }
  }
  return match;
}
