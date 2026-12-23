import { revalidateTag } from 'next/cache';
import { NextResponse, after } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { fmtDate, slotTimes } from '@/lib/board/format';
import { notifyMoved } from '@/lib/board/seatChanges';
import { isTimeSlot } from '@/lib/markets';

/** The host moves their meetup to another day or time. The pass and check in window move with it. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<{ date?: unknown; slot?: unknown }>(req);
  if (typeof b?.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(b.date) || Number.isNaN(Date.parse(b.date))) return fail('Pick a day.');
  if (!isTimeSlot(b.slot)) return fail('Pick morning, afternoon or evening.');
  const { date, slot } = { date: b.date, slot: b.slot };
  const { error } = await db.rpc('reschedule_meetup', { p_host: user.id, p_table: id, p_event_date: date, p_time_slot: slot });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }
  revalidateTag('board', { expire: 0 });
  after(() => notifyMoved(db, id, `${fmtDate(date)}, ${slotTimes(slot)}`));
  return json({ ok: true });
}
