import { NextResponse, after } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { prepublish } from '@/lib/safety/prepublish';
import { pausedNow, refuseText } from '@/lib/server/textPause';
import { clientIp, verifyTurnstile } from '@/lib/turnstile';
import { LIMITS, isOpener } from '@/lib/markets';
import { boardName, notifyBoard } from '@/lib/board/notify';

/** Say hi: a preset opener plus an optional screened 140-character note. No thread opens until the other member accepts. */
export async function POST(req: Request) {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const paused = await pausedNow(db, user.id);
  if (paused) return paused;
  const b = await readJson<{ recipient?: unknown; opener?: unknown; note?: unknown; turnstile?: unknown }>(req);
  if (!b) return fail('Invalid request.');
  if (!isUuid(b.recipient)) return fail('Member not found.', 404);
  if (!isOpener(b.opener)) return fail('Pick an opener.');

  const bot = await verifyTurnstile(b.turnstile, clientIp(req.headers));
  if (!bot.ok) return fail(bot.error);

  const note = prepublish(b.note, 'public', { maxLength: LIMITS.sayHiNote, allowEmpty: true });
  if (!note.ok) return refuseText(db, user.id, { surface: 'say_hi', raw: b.note, error: note.reason ?? 'Please rephrase your note.', field: 'note' });

  const { data: id, error } = await db.rpc('send_say_hi', { p_sender: user.id, p_recipient: b.recipient, p_opener: b.opener, p_note: note.text || null });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }

  const recipient = b.recipient;
  after(async () => {
    const name = await boardName(db, user.id);
    await notifyBoard(db, recipient, {
      type: 'say_hi',
      title: `${name} said hi`,
      description: 'Accept to open a meetup pass, or decline quietly.',
      link: '/me#intros',
      actorId: user.id,
      ref: String(id),
    });
  });
  return json({ id });
}
