import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { dbError, fail, json, readJson, requireMember } from '@/lib/server/api';
import { overLimit } from '@/lib/server/rateLimit';
import { prepublish } from '@/lib/safety/prepublish';
import { clientIp, verifyTurnstile } from '@/lib/turnstile';
import { LIMITS, isChip, isCitySlug, isGroupSize, isTimeSlot } from '@/lib/markets';
import { isRealDate } from '@/lib/board/expiry';
import { checkPlace } from '@/lib/board/place';
import { notifyCitySubscribers } from '@/lib/email/cityAlerts';

export const runtime = 'nodejs';

interface Body {
  city?: unknown;
  place?: unknown;
  public_place_confirmed?: unknown;
  title?: unknown;
  event_date?: unknown;
  time_slot?: unknown;
  group_size?: unknown;
  intent_tag?: unknown;
  note?: unknown;
  ladies_only?: unknown;
  is_private?: unknown;
  turnstile?: unknown;
}

/**
 * Post a meetup card. The place is free text: checkPlace() rejects contact details and private venues, and the host must
 * confirm it is public. The database checks the Intro Card, home city, active-meetup limit and the 14-day window.
 */
/** The form field each database refusal is about. */
const FIELD_OF: Record<string, string> = {
  TABLE_BAD_CITY: 'city',
  TABLE_HOME_CITY_ONLY: 'city',
  TABLE_BAD_PLACE: 'place',
  TABLE_PLACE_NOT_CONFIRMED: 'confirmed',
  TABLE_BAD_DATE: 'date',
  TABLE_BAD_SLOT: 'date',
  TABLE_SLOT_PASSED: 'date',
};

export async function POST(req: Request) {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const limited = await overLimit(db, user.id, 'post_meetup');
  if (limited) return limited;
  const b = await readJson<Body>(req);
  if (!b) return fail('Invalid request.');

  const bot = await verifyTurnstile(b.turnstile, clientIp(req.headers));
  if (!bot.ok) return fail(bot.error);

  if (!isCitySlug(b.city)) return fail('Pick Metro Manila, Cebu, Phnom Penh, Bangkok, or Chiang Mai.', 400, { field: 'city' });
  const place = checkPlace(b.place);
  if (!place.ok) return fail(place.error, 400, { field: 'place' });
  if (b.public_place_confirmed !== true) return fail('Confirm the place is public: no private homes or hotel rooms.', 400, { field: 'confirmed' });
  if (!isRealDate(b.event_date)) return fail('Pick a day.', 400, { field: 'date' });
  if (!isTimeSlot(b.time_slot)) return fail('Pick morning, afternoon or evening.', 400, { field: 'date' });
  if (!isGroupSize(b.group_size)) return fail('Pick a group size.');
  if (!isChip(b.intent_tag)) return fail('Pick what the meetup is for.');

  const title = prepublish(b.title, 'public', { maxLength: LIMITS.tableTitle });
  if (!title.ok) return fail(`Title: ${title.reason}`, 400, { field: 'title' });
  if (title.text.length < 3) return fail('Give the meetup a short title.', 400, { field: 'title' });
  const note = prepublish(b.note, 'public', { maxLength: LIMITS.tableNote, allowEmpty: true });
  if (!note.ok) return fail(`Note: ${note.reason}`, 400, { field: 'note' });

  const ladiesOnly = b.ladies_only === true;
  const isPrivate = b.is_private === true;

  const { data, error } = await db.rpc('create_hangout_table', {
    p_host: user.id,
    p_city: b.city,
    p_place: place.place,
    p_public_place_confirmed: true,
    p_title: title.text,
    p_event_date: b.event_date,
    p_time_slot: b.time_slot,
    p_group_size: b.group_size,
    p_intent_tag: b.intent_tag,
    p_note: note.text || null,
    p_ladies_only: ladiesOnly,
    p_is_private: isPrivate,
  });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code, field: FIELD_OF[e.code] });
  }
  const row = data as { id: string; code: string };
  revalidateTag('board', { expire: 0 });
  if (!isPrivate) {
    const { data: card } = await db.from('intro_cards').select('district').eq('user_id', user.id).maybeSingle();
    void notifyCitySubscribers(db, {
      city: b.city,
      tableId: row.id,
      hostEmail: user.email,
      hostDistrict: (card?.district as string | null) ?? null,
      isPrivate: false,
      meetup: {
        title: title.text,
        place: place.place,
        event_date: b.event_date,
        time_slot: b.time_slot,
        ladies_only: ladiesOnly,
      },
    });
  }
  return json({ id: row.id, code: row.code });
}
