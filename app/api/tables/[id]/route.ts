import { revalidateTag } from 'next/cache';
import { NextResponse, after } from 'next/server';
import { fail, isUuid, json, requireMember } from '@/lib/server/api';
import { notifyCancelled } from '@/lib/board/seatChanges';

/** Host cancels their own open or full table. It leaves the board at once; the record is kept. */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const { data, error } = await db
    .from('hangout_tables')
    .update({ status: 'cancelled' })
    .eq('id', id)
    .eq('host_id', user.id)
    .in('status', ['open', 'full'])
    .select('id')
    .maybeSingle();
  if (error) return fail('Could not cancel the meetup.', 500);
  if (!data) return fail('Only the host can cancel an open meetup.', 403);
  revalidateTag('board', { expire: 0 });
  after(() => notifyCancelled(db, id));
  return json({ ok: true });
}
