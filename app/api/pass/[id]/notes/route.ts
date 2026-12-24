import { NextResponse, after } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { MASK, prepublish } from '@/lib/safety/prepublish';
import { LIMITS } from '@/lib/markets';
import { chatClosed, loadPass, passCode } from '@/lib/pass/server';
import { notifyBoard } from '@/lib/board/notify';

/**
 * Send a message to the group chat of a meetup (or a note on an intro pass). Only the host and approved guests are on the
 * pass; the database checks that again. Every message is screened (payment, off-platform pushes, harassment), contacts are
 * masked, and the database limits how many one person can send. Members hear about it in the app only, never by email.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<{ body?: unknown }>(req);
  if (!b) return fail('Invalid request.');

  const screened = prepublish(b.body, 'pass_note', { maxLength: LIMITS.passNote });
  if (!screened.ok) return fail(screened.reason ?? "Please rephrase your note.", 400, { field: 'note' });

  const pass = await loadPass(db, id, user.id);
  if (!pass) return fail('Not found.', 404);
  if (chatClosed(pass)) return fail('This chat is archived.', 403, { code: 'CHAT_ARCHIVED' });

  const { data: noteId, error } = await db.rpc('post_pass_note', { p_pass: id, p_sender: user.id, p_body: screened.text });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }

  after(async () => {
    const others = pass.participants.map((p) => p.user_id).filter((p) => p !== user.id);
    // The chat hides messages between two people who blocked each other, so neither hears about them.
    const { data: blocks } = await db.from('never_show_again').select('blocker_id, blocked_id').or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`);
    const hidden = new Set((blocks ?? []).flatMap((x) => [x.blocker_id as string, x.blocked_id as string]));
    const chat = pass.kind === 'table';
    await Promise.all(
      others
        .filter((p) => !hidden.has(p))
        .map((p) =>
          notifyBoard(db, p, {
            type: 'pass_note',
            title: chat ? `New message in the ${passCode(pass)} chat` : `New note on ${passCode(pass)}`,
            description: chat ? 'Open the group chat to read it.' : 'Open your meetup pass to read it.',
            link: `/pass/${id}#notes`,
            actorId: user.id,
            ref: id,
          })
        )
    );
  });
  return json({ id: noteId, body: screened.text, masked: screened.text.includes(MASK) });
}
