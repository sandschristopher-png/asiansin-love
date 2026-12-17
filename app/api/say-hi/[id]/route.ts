import { NextResponse, after } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { boardName, notifyBoard } from '@/lib/board/notify';

/** Recipient accepts (opens an intro Meetup Pass for both) or declines (the sender is not told). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<{ accept?: unknown }>(req);
  if (!b || typeof b.accept !== 'boolean') return fail('Invalid request.');

  const { data: passId, error } = await db.rpc('respond_say_hi', { p_user: user.id, p_intro: id, p_accept: b.accept });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }

  if (b.accept && passId) {
    after(async () => {
      const { data: intro } = await db.from('say_hi_intros').select('sender_id').eq('id', id).maybeSingle();
      if (!intro) return;
      const name = await boardName(db, user.id);
      await notifyBoard(db, intro.sender_id as string, {
        type: 'say_hi_accepted',
        title: `${name} accepted your hello`,
        description: 'Pick a public place and time on your Meetup Pass.',
        link: `/pass/${passId}`,
        actorId: user.id,
        ref: String(passId),
      });
    });
  }
  return json({ pass_id: passId ?? null });
}
