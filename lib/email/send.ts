import type { SupabaseClient } from '@supabase/supabase-js';
import { DAILY_PER_MEMBER, DAILY_TOTAL, EMAIL_PREF, EMAIL_TYPES, SITE, buildEmail, meetupEmailsOn, offToken, sendEmail, type EmailMeetup, type EmailType } from '@/lib/email/alerts';

/**
 * Emails one member about one meetup, unless they turned meetup emails off, their address was never confirmed, or a daily
 * limit is reached. The notice on My board is saved either way. Never throws.
 */
export async function emailAlert(
  db: SupabaseClient,
  userId: string,
  a: { type: EmailType; tableId: string; link: string; who: string; key: string },
): Promise<void> {
  try {
    if (!meetupEmailsOn()) return;
    const token = offToken(userId);
    if (!token) return;
    const [{ data: meetup }, { data: profile, error: prefError }, { data: account }, { count, error: countError }] = await Promise.all([
      db.from('hangout_tables').select('title, place, event_date, time_slot').eq('id', a.tableId).maybeSingle(),
      db.from('profiles').select('notification_prefs').eq('id', userId).maybeSingle(),
      db.auth.admin.getUserById(userId),
      db.from('notifications').select('id', { count: 'exact', head: true }).in('type', [...EMAIL_TYPES]).gt('created_at', new Date(Date.now() - 86_400_000).toISOString()),
    ]);
    const user = account?.user;
    // When the switch cannot be read, stay quiet: someone who said no must not get an email.
    if (prefError || !meetup || !user?.email || !user.email_confirmed_at) return;
    if ((profile?.notification_prefs as Record<string, unknown> | null)?.[EMAIL_PREF] === false) return;
    if (countError || (count ?? 0) > DAILY_TOTAL) return console.warn('[email] daily limit reached or unknown, not sent');
    const { data: allowed, error: limitError } = await db.rpc('hit_rate_limit', { p_user: userId, p_action: 'alert_email', p_max: DAILY_PER_MEMBER, p_seconds: 86_400 });
    if (limitError || allowed === false) return;

    const offUrl = `${SITE}/api/email/off?u=${userId}&t=${token}`;
    await sendEmail(user.email, a.key, { ...buildEmail(a.type, { who: a.who, link: a.link, meetup: meetup as EmailMeetup, offUrl }), offUrl });
  } catch (err) {
    console.warn('[email] failed:', err instanceof Error ? err.message : 'unknown');
  }
}
