import { NextResponse, after } from 'next/server';
import { dbError, fail, isUuid, json, requireMember } from '@/lib/server/api';
import { checkLocation } from '@/lib/server/locationCheck';
import { pausedNow } from '@/lib/server/textPause';
import { overLimit } from '@/lib/server/rateLimit';
import { boardName, notifyBoard } from '@/lib/board/notify';

/** Ask for a seat. The host approves or declines; nothing is shared until then. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const paused = await pausedNow(db, user.id);
  if (paused) return paused;
  const limited = await overLimit(db, user.id, 'seat');
  if (limited) return limited;

  const gate = await checkLocation(db, req.headers, user.id, { id });
  if (gate) return fail(gate.error, 403, { code: gate.code });
  const { data: requestId, error } = await db.rpc('request_seat', { p_user: user.id, p_table: id });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }

  after(async () => {
    const { data: t } = await db.from('hangout_tables').select('host_id, code').eq('id', id).maybeSingle();
    if (!t) return;
    const name = await boardName(db, user.id);
    await notifyBoard(db, t.host_id as string, {
      type: 'seat_request',
      title: `${name} asked for a seat at ${t.code}`,
      description: 'Approve or decline from My board.',
      link: '/me#requests',
      actorId: user.id,
      ref: String(requestId),
    });
  });
  return json({ id: requestId });
}

/** Withdraw your own pending request, or leave the waitlist. */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const { error } = await db
    .from('seat_requests')
    .update({ status: 'withdrawn', decided_at: new Date().toISOString() })
    .eq('table_id', id)
    .eq('requester_id', user.id)
    .in('status', ['pending', 'waitlisted']);
  if (error) return fail('Could not withdraw.', 500);
  return json({ ok: true });
}
