import { revalidateTag } from 'next/cache';
import { NextResponse, after } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { notifyBoard } from '@/lib/board/notify';

/** Host approves or declines a seat request. Approval adds both to the meetup's pass. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<{ approve?: unknown }>(req);
  if (!b || typeof b.approve !== 'boolean') return fail('Invalid request.');

  const { data: passId, error } = await db.rpc('decide_seat', { p_host: user.id, p_request: id, p_approve: b.approve });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }

  // The host has answered, so the request no longer counts in their bell. Done before replying: the bell reloads next.
  const { error: unread } = await db.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('type', 'seat_request').eq('payload->>ref', id).eq('is_read', false);
  if (unread) console.warn('[seats] could not mark the request as read:', unread.message);

  after(async () => {
    const { data: r } = await db.from('seat_requests').select('requester_id, table_id').eq('id', id).maybeSingle();
    if (!r) return;
    const { data: t } = await db.from('hangout_tables').select('code').eq('id', r.table_id).maybeSingle();
    const code = (t?.code as string) ?? 'your meetup';
    await notifyBoard(db, r.requester_id as string, b.approve
      ? { type: 'seat_approved', title: `You have a seat at ${code}`, description: 'Your meetup pass is ready.', link: passId ? `/pass/${passId}` : '/me', actorId: user.id, ref: id, tableId: r.table_id as string }
      : { type: 'seat_declined', title: `The host could not fit you in at ${code}`, description: 'Other meetups are open this week.', link: '/meetups', actorId: user.id, ref: id });
  });
  if (b.approve) revalidateTag('board', { expire: 0 });
  return json({ pass_id: passId ?? null });
}
