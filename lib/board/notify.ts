/**
 * Board notifications: one row in public.notifications (the existing notification system), a best-effort web push, and an
 * email for the four kinds in lib/email/alerts.ts.
 * Never throws: a failed notification must not fail the member's action. Titles never quote member-written text.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { isEmailType } from '@/lib/email/alerts';
import { emailAlert } from '@/lib/email/send';
import { sendPushToUser } from '@/lib/pushSender';

export type BoardNotifType = 'seat_request' | 'seat_approved' | 'seat_declined' | 'say_hi' | 'say_hi_accepted' | 'pass_note' | 'fraud_ban' | 'no_show' | 'seat_left' | 'down_to_two' | 'waitlist_open' | 'meetup_moved' | 'meetup_cancelled';

export async function notifyBoard(
  db: SupabaseClient,
  userId: string,
  n: { type: BoardNotifType; title: string; description: string; link: string; actorId?: string | null; ref?: string; /** The meetup, for kinds that are also emailed. */ tableId?: string; /** First name shown in the email. */ who?: string }
): Promise<void> {
  try {
    // A busy chat is one line in Updates, not twenty: the new notice replaces older unread ones for the same chat and
    // carries how many messages are waiting.
    const thread = n.type === 'pass_note' ? n.ref : undefined;
    const { data: waiting } = thread
      ? await db.from('notifications').select('payload').eq('user_id', userId).eq('type', 'pass_note').eq('is_read', false).eq('payload->>ref', thread).order('created_at', { ascending: false }).limit(1).maybeSingle()
      : { data: null };
    const unread = waiting ? (Number((waiting.payload as { unread?: unknown } | null)?.unread) || 1) + 1 : 1;
    const { data: row, error } = await db.from('notifications').insert({
      user_id: userId,
      actor_id: n.actorId ?? null,
      type: n.type,
      title: n.title,
      description: n.description,
      link_url: n.link,
      payload: { kind: n.type, ref: n.ref ?? null, ...(thread ? { unread } : {}) },
      is_read: false,
    }).select('id, created_at').maybeSingle();
    if (error) console.warn('[board notify] insert failed:', error.message);
    // Only older ones, so two messages at the same moment never remove each other.
    if (thread && row?.id) {
      await db.from('notifications').delete().eq('user_id', userId).eq('type', 'pass_note').eq('is_read', false).eq('payload->>ref', thread).neq('id', row.id).lte('created_at', row.created_at);
    }
    // Asking, withdrawing and asking again reuses one request id, so the host gets one email a day for it, not one per try.
    const key = `${n.type}/${n.type === 'seat_request' ? n.ref : row?.id ?? n.ref}/${userId}`;
    await Promise.all([
      sendPushToUser({ userId, type: 'message', body: n.title, url: n.link, tag: `${n.type}:${n.ref ?? ''}` }).catch(() => {}),
      isEmailType(n.type) && n.tableId ? emailAlert(db, userId, { type: n.type, tableId: n.tableId, link: n.link, who: n.who ?? 'A member', key }) : null,
    ]);
  } catch (err) {
    console.warn('[board notify] failed:', err);
  }
}

/** A member's board name (Intro Card display name), used only in notification titles. */
export async function boardName(db: SupabaseClient, userId: string): Promise<string> {
  const { data } = await db.from('intro_cards').select('display_name').eq('user_id', userId).maybeSingle();
  return (data?.display_name as string | undefined)?.split(/\s+/)[0] || 'A member';
}
