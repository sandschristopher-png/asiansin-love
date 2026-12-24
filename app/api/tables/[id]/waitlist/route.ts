import { NextResponse } from 'next/server';
import { dbError, fail, isUuid, json, requireMember } from '@/lib/server/api';
import { overLimit } from '@/lib/server/rateLimit';

/** Join the waitlist of a full meetup (up to 2 people). Leaving it is DELETE /api/tables/[id]/seat. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const limited = await overLimit(db, user.id, 'seat');
  if (limited) return limited;
  const { data, error } = await db.rpc('join_waitlist', { p_user: user.id, p_table: id });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }
  return json({ id: data });
}
