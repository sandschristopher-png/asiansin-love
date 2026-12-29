'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { splitLocale } from '@/lib/i18n/site';
import { hasSession } from '@/lib/client/useSignedIn';
import { chatPassId, type NoticeType } from '@/lib/board/notices';
import { chatArrived, openChatId, showChatPreview } from '@/lib/client/chat';
import { refreshNotices } from '@/lib/client/notices';
import { showBanner, type Banner } from '@/lib/feedback/banner';

/** Every kind of notice shows in the banner. The type makes a new kind without an icon a build error. */
const ICON: Record<NoticeType, NonNullable<Banner['icon']>> = {
  seat_request: 'seat',
  seat_approved: 'approved',
  seat_declined: 'update',
  waitlist_open: 'seat',
  meetup_moved: 'moved',
  meetup_cancelled: 'cancelled',
  seat_left: 'update',
  down_to_two: 'update',
  say_hi: 'hello',
  say_hi_accepted: 'hello',
  pass_note: 'note',
  no_show: 'update',
  fraud_ban: 'update',
};
type Row = { id?: string; type?: string; title?: string | null; description?: string | null; link_url?: string | null };

/**
 * Signed-in members only: listens for new rows in the member's own `notifications` (Realtime applies the table's row
 * security, so nobody hears anyone else's), shows each in the top banner and updates the bell. After a dropped connection the
 * bell catches up by itself. A chat message goes straight into its drawer when that is open; otherwise the
 * chat pill at the bottom shows who wrote and the first line. Chat never uses the top banner.
 */
export function LiveAlerts() {
  const router = useRouter();

  useEffect(() => {
    if (!hasSession()) return;
    let stopped = false;
    let stop: (() => void) | null = null;

    const onRow = async (row: Row) => {
      const icon = ICON[row.type as NoticeType] as Banner['icon'];
      if (!row.id || !icon || !row.title) return;
      const chat = row.type === 'pass_note' ? chatPassId(row.link_url) : null;
      const onScreen = () => chat !== null && openChatId() === chat && document.visibilityState === 'visible';
      if (onScreen()) return chatArrived();
      void refreshNotices();
      const href = row.link_url?.startsWith('/') ? row.link_url : '/me';
      const here = splitLocale(window.location.pathname).path;
      // These pages show what just changed, so bring them up to date in place.
      if (!chat && (here === '/me' || here.startsWith('/pass/') || (here.startsWith('/meetups/') && here !== '/meetups/new'))) router.refresh();

      // Who it is from and the first line of a message, checked on the server. The plain title is enough without them.
      const more = await fetch(`/api/notifications/${row.id}`, { cache: 'no-store', signal: AbortSignal.timeout(4000) })
        .then((r) => (r.ok ? (r.json() as Promise<{ title?: string; preview?: string; photo?: string | null; chat?: string }>) : null))
        .catch(() => null);
      if (stopped) return;
      if (row.type === 'pass_note') {
        // Only for a meetup the server confirms this member still has a seat at, and never over an open chat.
        if (onScreen()) chatArrived();
        else if (more?.chat && more.preview && openChatId() === null) showChatPreview({ id: row.id, passId: more.chat, text: more.preview });
        return;
      }
      showBanner({ id: row.id, icon, href, title: more?.title || row.title, preview: more?.preview || row.description || undefined, photo: more?.photo });
    };

    // Loaded after the page is up, so signed-out visitors never download it.
    void (async () => {
      const { live, livePass } = await import('@/lib/client/live');
      const userId = (await livePass())?.user;
      if (stopped || !userId) return;
      await live.realtime.setAuth();
      if (stopped) return;
      const channel = live
        .channel(`live-alerts-${userId}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, (p) => void onRow(p.new as Row))
        .subscribe((status) => status === 'SUBSCRIBED' && void refreshNotices());
      stop = () => void live.removeChannel(channel);
    })().catch(() => {});

    return () => {
      stopped = true;
      stop?.();
    };
  }, [router]);

  return null;
}
