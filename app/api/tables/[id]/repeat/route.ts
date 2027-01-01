import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { addDays, isBookable, localDate } from '@/lib/board/expiry';
import { notifyCitySubscribers } from '@/lib/email/cityAlerts';
import { isCitySlug, isGroupSize, isTimeSlot, type GroupSize } from '@/lib/markets';
import { dbError, fail, isUuid, json, requireMember } from '@/lib/server/api';
import { memberHasLocalPass } from '@/lib/server/localPass';
import { overLimit } from '@/lib/server/rateLimit';

export const runtime = 'nodejs';

/**
 * Local Pass perk: duplicate a hosted meetup card to the same day of week and time slot next week in one tap.
 * Enforces host ownership, Local Pass entitlement, active meetup cap, and the 14-day booking window.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return fail('Meetup not found.', 404);

  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;

  const hasPass = await memberHasLocalPass(user.id);
  if (!hasPass) return fail('Local Pass is required to repeat a meetup.', 403, { code: 'LOCAL_PASS_REQUIRED' });

  const limited = await overLimit(db, user.id, 'post_meetup');
  if (limited) return limited;

  const { data: source } = await db
    .from('hangout_tables')
    .select('host_id, city, place, title, event_date, time_slot, group_size, intent_tag, note, ladies_only, is_private, status')
    .eq('id', id)
    .maybeSingle();

  if (!source) return fail('Meetup not found.', 404);
  if (source.host_id !== user.id) return fail('Only the host can repeat this meetup.', 403, { code: 'NOT_HOST' });
  if (source.status === 'hidden') return fail('This meetup cannot be repeated while under review.', 400);
  if (!isCitySlug(source.city) || !isTimeSlot(source.time_slot)) return fail('Could not repeat this meetup.', 400);

  const now = new Date();
  const today = localDate(source.city, now);
  let nextDate = addDays(source.event_date as string, 7);
  while (nextDate < today) {
    nextDate = addDays(nextDate, 7);
  }
  if (!isBookable(source.city, nextDate, source.time_slot, now)) {
    return fail('Next week is outside the 14-day booking window yet. Try again closer to the date.', 400, { code: 'TABLE_BAD_DATE' });
  }

  const groupSize: GroupSize = isGroupSize(source.group_size) ? source.group_size : 'small_3_4';
  const ladiesOnly = source.ladies_only === true;
  const isPrivate = source.is_private === true;

  const { data, error } = await db.rpc('create_hangout_table', {
    p_host: user.id,
    p_city: source.city,
    p_place: source.place,
    p_public_place_confirmed: true,
    p_title: source.title,
    p_event_date: nextDate,
    p_time_slot: source.time_slot,
    p_group_size: groupSize,
    p_intent_tag: source.intent_tag,
    p_note: source.note ?? null,
    p_ladies_only: ladiesOnly,
    p_is_private: isPrivate,
  });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }

  const row = data as { id: string; code: string };
  revalidateTag('board', { expire: 0 });
  if (!isPrivate) {
    const { data: card } = await db.from('intro_cards').select('district').eq('user_id', user.id).maybeSingle();
    void notifyCitySubscribers(db, {
      city: source.city,
      tableId: row.id,
      hostEmail: user.email,
      hostDistrict: (card?.district as string | null) ?? null,
      isPrivate: false,
      meetup: {
        title: source.title as string,
        place: source.place as string,
        event_date: nextDate,
        time_slot: source.time_slot,
        ladies_only: ladiesOnly,
      },
    });
  }
  return json({ id: row.id, code: row.code, event_date: nextDate });
}
