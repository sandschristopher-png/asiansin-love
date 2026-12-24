/**
 * The fraud_ban hook shared by /api/admin/fraud-ban and the report queue's Ban action: hides the banned member's Intro
 * Card and live tables (fraud_ban_contacts) and sends every member who shared a Meetup Pass, a seat or a "Say hi" with
 * them a safety notice. The notice never names the banned member.
 */
import { revalidateTag } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import { notifyBoard } from '@/lib/board/notify';

export async function notifyFraudBanContacts(db: SupabaseClient, bannedId: string): Promise<{ ok: true; notified: number } | { ok: false }> {
  const { data, error } = await db.rpc('fraud_ban_contacts', { p_banned: bannedId });
  if (error) {
    console.error('[fraudBan] fraud_ban_contacts failed:', error.message);
    return { ok: false };
  }
  revalidateTag('board', { expire: 0 });
  const contacts = ((data ?? []) as { contact_id: string }[]).map((r) => r.contact_id);
  await Promise.all(
    contacts.map((id) =>
      notifyBoard(db, id, {
        type: 'fraud_ban',
        title: 'Safety notice about a recent contact',
        description: 'A member you met through a meetup pass was removed for fraud. Never send money to anyone you meet here. If you did, contact support.',
        link: '/safety#money',
        ref: bannedId,
      })
    )
  );
  return { ok: true, notified: contacts.length };
}
