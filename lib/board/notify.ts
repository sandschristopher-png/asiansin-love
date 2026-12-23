/**
 * Board notifications: one row in public.notifications (the existing notification system) plus a best-effort web push.
 * Never throws: a failed notification must not fail the member's action. Titles never quote member-written text.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { sendPushToUser } from '@/lib/pushSender';

export type BoardNotifType = 'seat_request' | 'seat_approved' | 'seat_declined' | 'say_hi' | 'say_hi_accepted' | 'pass_note' | 'fraud_ban' | 'no_show' | 'seat_left' | 'down_to_two' | 'waitlist_open' | 'meetup_moved' | 'meetup_cancelled';

export async function notifyBoard(
  db: SupabaseClient,
  userId: string,
  n: { type: BoardNotifType; title: string; description: string; link: string; actorId?: string | null; ref?: string }
): Promise<void> {
  try {
    const { error } = await db.from('notifications').insert({
      user_id: userId,
      actor_id: n.actorId ?? null,
      type: n.type,
      title: n.title,
      description: n.description,
      link_url: n.link,
      payload: { kind: n.type, ref: n.ref ?? null },
      is_read: false,
    });
    if (error) console.warn('[board notify] insert failed:', error.message);
    await sendPushToUser({ userId, type: 'message', body: n.title, url: n.link, tag: `${n.type}:${n.ref ?? ''}` }).catch(() => {});
  } catch (err) {
    console.warn('[board notify] failed:', err);
  }
}

/** A member's board name (Intro Card display name), used only in notification titles. */
export async function boardName(db: SupabaseClient, userId: string): Promise<string> {
  const { data } = await db.from('intro_cards').select('display_name').eq('user_id', userId).maybeSingle();
  return (data?.display_name as string | undefined)?.split(/\s+/)[0] || 'A member';
}
