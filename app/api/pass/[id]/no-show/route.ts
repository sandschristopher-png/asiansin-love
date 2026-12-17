import { NextResponse } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';

/** Host marks an approved guest who did not check in, in the 48 hours after the table ends. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<{ target?: unknown }>(req);
  if (!b || !isUuid(b.target)) return fail('Pick a guest.');

  const { error } = await db.rpc('mark_no_show', { p_pass: id, p_host: user.id, p_target: b.target });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }
  // The guest's cooldown is visible to them on My board; we do not tell the host how many no-shows the guest has.
  return json({ ok: true });
}
