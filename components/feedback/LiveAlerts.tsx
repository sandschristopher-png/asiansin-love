'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { hasSession } from '@/lib/client/useSignedIn';
import { showBanner, type Banner } from '@/lib/feedback/banner';

const ICON: Record<string, Banner['icon']> = { seat_request: 'seat', seat_approved: 'approved', pass_note: 'note' };
type Row = { id?: string; type?: string; title?: string | null; description?: string | null; link_url?: string | null };

/**
 * Signed-in members only: listens for new rows in the member's own `notifications` (Realtime applies the table's row
 * security, so nobody hears anyone else's) and shows seat requests, seat approvals and new notes in the top banner.
 * A note on the pass that is already open and on screen refreshes the thread instead of popping up.
 */
export function LiveAlerts() {
  const router = useRouter();

  useEffect(() => {
    if (!hasSession()) return;
    let stopped = false;
    let stop: (() => void) | null = null;

    const onRow = async (row: Row) => {
      const icon = row.type ? ICON[row.type] : undefined;
      if (!row.id || !icon || !row.title) return;
      const href = row.link_url?.startsWith('/') ? row.link_url : '/me';
      const here = window.location.pathname;
      const thread = row.type === 'pass_note' && href.split(/[?#]/)[0] === here;
      // These pages show what just changed, so bring them up to date in place.
      if (thread || here === '/me' || here.startsWith('/meetups/') && here !== '/meetups/new') router.refresh();
      if (thread && document.visibilityState === 'visible') return;

      // Who it is from and the first line of the note, both checked on the server. The plain title is enough without them.
      const more = await fetch(`/api/notifications/${row.id}`, { cache: 'no-store', signal: AbortSignal.timeout(4000) })
        .then((r) => (r.ok ? (r.json() as Promise<{ title?: string; preview?: string; photo?: string | null }>) : null))
        .catch(() => null);
      if (stopped) return;
      showBanner({ id: row.id, icon, href, title: more?.title || row.title, preview: more?.preview || row.description || undefined, photo: more?.photo });
    };

    // Loaded after the page is up, so signed-out visitors never download it.
    void (async () => {
      const { supabase } = await import('@/lib/supabase/client');
      const { data } = await supabase.auth.getSession();
      if (stopped || !data.session) return;
      const userId = data.session.user.id;
      await supabase.realtime.setAuth(data.session.access_token);
      if (stopped) return;
      const channel = supabase
        .channel(`live-alerts-${userId}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, (p) => void onRow(p.new as Row))
        .subscribe();
      stop = () => void supabase.removeChannel(channel);
    })().catch(() => {});

    return () => {
      stopped = true;
      stop?.();
    };
  }, [router]);

  return null;
}
