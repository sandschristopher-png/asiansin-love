import { NextResponse } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { isTimeSlot } from '@/lib/markets';
import { isRealDate } from '@/lib/board/expiry';
import { checkPlace } from '@/lib/board/place';

/** Intro passes: either member sets the public place (free text, checked here), day and slot. Locked after the first check-in. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<{ place?: unknown; public_place_confirmed?: unknown; date?: unknown; slot?: unknown }>(req);
  if (!b) return fail('Invalid request.');
  const place = checkPlace(b.place);
  if (!place.ok) return fail(place.error, 400, { field: 'place' });
  if (b.public_place_confirmed !== true) return fail('Confirm the place is public: no private homes or hotel rooms.', 400, { field: 'confirmed' });
  if (!isRealDate(b.date)) return fail('Pick a day.', 400, { field: 'date' });
  if (!isTimeSlot(b.slot)) return fail('Pick morning, afternoon or evening.', 400, { field: 'date' });

  const { error } = await db.rpc('set_pass_plan', { p_user: user.id, p_pass: id, p_place: place.place, p_date: b.date, p_slot: b.slot });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }
  return json({ ok: true });
}
