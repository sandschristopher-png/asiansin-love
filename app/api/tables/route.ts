import { NextResponse } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { prepublish } from '@/lib/safety/prepublish';
import { clientIp, verifyTurnstile } from '@/lib/turnstile';
import { LIMITS, isChip, isGroupSize, isTimeSlot } from '@/lib/markets';

export const runtime = 'nodejs';

interface Body {
  spot_id?: unknown;
  title?: unknown;
  event_date?: unknown;
  time_slot?: unknown;
  group_size?: unknown;
  intent_tag?: unknown;
  note?: unknown;
  turnstile?: unknown;
}

/** Open a table. The database checks the Intro Card, home city, active-table limit, spot and the 14-day window. */
export async function POST(req: Request) {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<Body>(req);
  if (!b) return fail('Invalid request.');

  const bot = await verifyTurnstile(b.turnstile, clientIp(req.headers));
  if (!bot.ok) return fail(bot.error);

  if (!isUuid(b.spot_id)) return fail('Pick a listed public cafe, park or restaurant.');
  if (typeof b.event_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(b.event_date)) return fail('Pick a day.');
  if (!isTimeSlot(b.time_slot)) return fail('Pick morning, afternoon or evening.');
  if (!isGroupSize(b.group_size)) return fail('Pick a group size.');
  if (!isChip(b.intent_tag)) return fail('Pick what the table is for.');

  const title = prepublish(b.title, 'public', { maxLength: LIMITS.tableTitle });
  if (!title.ok) return fail(`Title: ${title.reason}`);
  if (title.text.length < 3) return fail('Give the table a short title.');
  const note = prepublish(b.note, 'public', { maxLength: LIMITS.tableNote, allowEmpty: true });
  if (!note.ok) return fail(`Note: ${note.reason}`);

  const { data, error } = await db.rpc('create_hangout_table', {
    p_host: user.id,
    p_spot_id: b.spot_id,
    p_title: title.text,
    p_event_date: b.event_date,
    p_time_slot: b.time_slot,
    p_group_size: b.group_size,
    p_intent_tag: b.intent_tag,
    p_note: note.text || null,
  });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }
  const row = data as { id: string; code: string };
  return json({ id: row.id, code: row.code });
}
