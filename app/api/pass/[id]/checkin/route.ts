import { NextResponse } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { loadPass } from '@/lib/pass/server';
import { PassSecretMissingError, passSecret, verifyCode } from '@/lib/pass/token';

/** How many people on this pass have checked in, for its participants. The open pass asks this every few seconds, so it is one small read. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { data, error } = await auth.db.from('pass_participants').select('user_id, checked_in_at').eq('pass_id', id);
  if (error) return fail('Could not load check-ins.', 500);
  if (!data.some((p) => p.user_id === auth.user.id)) return fail('Pass not found.', 404);
  return json({ arrived: data.filter((p) => p.checked_in_at).length });
}

/**
 * Confirm a meetup by entering or scanning the other participant's rotating code. No location is asked for or used.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<{ code?: unknown }>(req);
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

  const { data, error } = await db.rpc('confirm_checkin', { p_pass: id, p_scanner: user.id, p_shower: shower });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }
  const result = data as { credited: boolean; met_irl_count: number };
  return json({ credited: result.credited, met_irl_count: result.met_irl_count });
}
