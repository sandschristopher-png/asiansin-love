import { revalidateTag } from 'next/cache';
import { NextResponse, after } from 'next/server';
import { dbError, fail, isUuid, json, requireMember } from '@/lib/server/api';
import { boardName } from '@/lib/board/notify';
import { notifySeatLeft, type LeaveResult } from '@/lib/board/seatChanges';

/** An approved guest gives up their own seat. The seat reopens and the waitlist becomes normal requests. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const { data, error } = await db.rpc('leave_seat', { p_user: user.id, p_table: id });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }
  revalidateTag('board', { expire: 0 });
  after(async () => notifySeatLeft(db, id, await boardName(db, user.id), data as LeaveResult));
  return json({ ok: true });
}
