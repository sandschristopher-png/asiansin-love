import { normalizeEmail } from '@/lib/authCode';
import { isCitySlug } from '@/lib/markets';
import { fail, json, readJson } from '@/lib/server/api';
import { currentUser, serviceDb } from '@/lib/server/clients';
import { clientIp } from '@/lib/turnstile';

export const runtime = 'nodejs';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 8;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_IP) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 500) {
    for (const [k, list] of hits) {
      if (list.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
    }
  }
  return false;
}

interface Body {
  city?: unknown;
  email?: unknown;
}

/** Save an email alert request for one city board. Works for signed-out visitors and signed-in members. */
export async function POST(req: Request) {
  const ip = clientIp(req.headers) || 'unknown';
  if (rateLimited(ip)) return fail('That is a lot in a short time. Please try again later.', 429);

  const b = await readJson<Body>(req);
  if (!b) return fail('Invalid request.');
  if (!isCitySlug(b.city)) return fail('Pick Metro Manila, Cebu, Phnom Penh, Bangkok, or Chiang Mai.');

  const user = await currentUser();
  const email = normalizeEmail(b.email ?? user?.email ?? null);
  if (!email) return fail('Enter a valid email address.');

  const db = serviceDb();
  if (!db) return fail('Service unavailable.', 503);

  const { error } = await db.from('city_alerts').upsert(
    {
      city: b.city,
      email,
      user_id: user?.id ?? null,
      active: true,
    },
    { onConflict: 'city,email' },
  );
  if (error) {
    console.warn('[city alerts] upsert failed:', error.message);
    return fail('Could not save your alert. Please try again.', 500);
  }
  return json({ ok: true });
}
