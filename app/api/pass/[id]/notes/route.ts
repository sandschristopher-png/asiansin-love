import { NextResponse, after } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { MASK, prepublish } from '@/lib/safety/prepublish';
import { pausedNow, refuseText } from '@/lib/server/textPause';
import { LIMITS } from '@/lib/markets';
import { loadPass, passCode } from '@/lib/pass/server';
import { notifyBoard } from '@/lib/board/notify';

/**
 * Post a note on the pass thread. Every note is screened (payment, off-platform pushes, harassment) and contacts are
 * masked. The database rate-limits per pass (20 a day, 5 seconds apart).
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const paused = await pausedNow(db, user.id);
  if (paused) return paused;
  const b = await readJson<{ body?: unknown }>(req);
  if (!b) return fail('Invalid request.');

  const screened = prepublish(b.body, 'pass_note', { maxLength: LIMITS.passNote });
  if (!screened.ok) return refuseText(db, user.id, { surface: 'pass_note', raw: b.body, error: screened.reason ?? 'Please rephrase your note.', field: 'note', mode: 'pass_note' });

  const { data: noteId, error } = await db.rpc('post_pass_note', { p_pass: id, p_sender: user.id, p_body: screened.text });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }

  after(async () => {
    const pass = await loadPass(db, id, user.id);
    if (!pass) return;
    for (const p of pass.participants) {
      if (p.user_id === user.id) continue;
      await notifyBoard(db, p.user_id, { type: 'pass_note', title: `New note on ${passCode(pass)}`, description: 'Open your meetup pass to read it.', link: `/pass/${id}#notes`, actorId: user.id, ref: id });
    }
  });
  return json({ id: noteId, body: screened.text, masked: screened.text.includes(MASK) });
}
