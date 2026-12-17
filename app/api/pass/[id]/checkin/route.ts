import { NextResponse } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { loadPass } from '@/lib/pass/server';
import { PassSecretMissingError, passSecret, verifyCode } from '@/lib/pass/token';
import { locationVerified } from '@/lib/pass/checkin';

/**
 * Confirm a meetup by entering or scanning the other participant's rotating code. The device position, if shared, is
 * compared with the venue here and only the resulting boolean is stored. Coordinates are never logged or saved.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<{ code?: unknown; lat?: unknown; lng?: unknown }>(req);
  if (!b) return fail('Invalid request.');

  const pass = await loadPass(db, id, user.id);
  if (!pass) return fail('Pass not found.', 404);

  let secret: string;
  try {
    secret = passSecret();
  } catch (err) {
    if (err instanceof PassSecretMissingError) return fail('Check-in is not configured yet.', 503);
    throw err;
  }
  const others = pass.participants.filter((p) => p.user_id !== user.id && !p.no_show).map((p) => p.user_id);
  const shower = verifyCode(secret, id, others, b.code, Date.now());
  if (!shower) return fail('That code is not right. Codes change every 60 seconds.', 400, { code: 'CODE_MISMATCH' });

  const verified = locationVerified({ lat: b.lat, lng: b.lng }, pass.spot ? { lat: Number(pass.spot.lat), lng: Number(pass.spot.lng) } : null);

  const { data, error } = await db.rpc('confirm_checkin', { p_pass: id, p_scanner: user.id, p_shower: shower, p_location_verified: verified });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }
  const result = data as { credited: boolean; met_irl_count: number };
  return json({ credited: result.credited, met_irl_count: result.met_irl_count, location_verified: verified });
}
