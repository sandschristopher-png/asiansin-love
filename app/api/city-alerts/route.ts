import { NextResponse } from 'next/server';
import { normalizeEmail } from '@/lib/authCode';
import { isCitySlug, isDistrictOf } from '@/lib/markets';
import { fail, json, readJson, requireMember } from '@/lib/server/api';
import { currentUser, serviceDb } from '@/lib/server/clients';
import { memberHasLocalPass } from '@/lib/server/localPass';
import { clientIp } from '@/lib/turnstile';

export const runtime = 'nodejs';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 12;
const MAX_DISTRICT_ALERTS = 5;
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
  district?: unknown;
}

/** List active instant district alerts for the signed-in Local Pass member. */
export async function GET() {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const email = normalizeEmail(user.email ?? null);
  if (!email) return json({ alerts: [] });

  const { data, error } = await db
    .from('city_alerts')
    .select('city, district')
    .eq('email', email)
    .eq('active', true)
    .not('district', 'is', null)
    .order('created_at', { ascending: true });
  if (error) return fail('Could not load district alerts.', 500);
  return json({ alerts: (data ?? []) as { city: string; district: string }[] });
}

/**
 * Save an email alert for one city board (free, works signed-out or signed-in) or an instant district alert
 * (Local Pass members only).
 */
export async function POST(req: Request) {
  const ip = clientIp(req.headers) || 'unknown';
  if (rateLimited(ip)) return fail('That is a lot in a short time. Please try again later.', 429);

  const b = await readJson<Body>(req);
  if (!b) return fail('Invalid request.');
  if (!isCitySlug(b.city)) return fail('Pick Metro Manila, Cebu, Phnom Penh, Bangkok, or Chiang Mai.');

  const rawDistrict = typeof b.district === 'string' && b.district.trim() ? b.district.trim() : null;
  if (rawDistrict && (!isDistrictOf(b.city, rawDistrict) || rawDistrict === 'Other')) {
    return fail('Pick a neighborhood in that city.');
  }

  const user = await currentUser();
  if (rawDistrict) {
    if (!user) return fail('Please sign in.', 401);
    const hasPass = await memberHasLocalPass(user.id);
    if (!hasPass) return fail('Local Pass is required for district alerts.', 403, { code: 'LOCAL_PASS_REQUIRED' });
  }

  const email = normalizeEmail(rawDistrict ? user?.email ?? null : b.email ?? user?.email ?? null);
  if (!email) return fail('Enter a valid email address.');

  const db = serviceDb();
  if (!db) return fail('Service unavailable.', 503);

  let existingQ = db.from('city_alerts').select('id, active').eq('city', b.city).eq('email', email);
  existingQ = rawDistrict ? existingQ.eq('district', rawDistrict) : existingQ.is('district', null);
  const { data: existing } = await existingQ.maybeSingle();

  if (rawDistrict && (!existing || !existing.active)) {
    const { count } = await db
      .from('city_alerts')
      .select('id', { count: 'exact', head: true })
      .eq('email', email)
      .eq('active', true)
      .not('district', 'is', null);
    if ((count ?? 0) >= MAX_DISTRICT_ALERTS) {
      return fail(`You can watch up to ${MAX_DISTRICT_ALERTS} neighborhoods at a time.`);
    }
  }

  if (existing?.id) {
    const { error } = await db
      .from('city_alerts')
      .update({ active: true, user_id: user?.id ?? null })
      .eq('id', existing.id);
    if (error) {
      console.warn('[city alerts] update failed:', error.message);
      return fail('Could not save your alert. Please try again.', 500);
    }
  } else {
    const { error } = await db.from('city_alerts').insert({
      city: b.city,
      email,
      user_id: user?.id ?? null,
      district: rawDistrict,
      active: true,
    });
    if (error && error.code !== '23505') {
      console.warn('[city alerts] insert failed:', error.message);
      return fail('Could not save your alert. Please try again.', 500);
    }
  }
  return json({ ok: true, city: b.city, district: rawDistrict });
}

/** Turn off one watched neighborhood alert for the signed-in member. */
export async function DELETE(req: Request) {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const email = normalizeEmail(user.email ?? null);
  if (!email) return fail('No email address on your account.');

  const b = await readJson<Body>(req);
  if (!b || !isCitySlug(b.city) || typeof b.district !== 'string' || !isDistrictOf(b.city, b.district)) {
    return fail('Invalid neighborhood.');
  }

  const { error } = await db
    .from('city_alerts')
    .update({ active: false })
    .eq('city', b.city)
    .eq('email', email)
    .eq('district', b.district);
  if (error) return fail('Could not remove that alert.', 500);
  return json({ ok: true });
}
