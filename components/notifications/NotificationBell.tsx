'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { MarkAllRead, NoticeList, useNotices } from '@/components/notifications/NoticeList';
import { refreshNotices } from '@/lib/client/notices';

/**
 * The header bell, signed-in members only: how many notices are unread, and a short list under it with Mark all read and a
 * dismiss cross per row. The count refreshes on every page, when the tab comes back, and when a live alert arrives
 * (components/feedback/LiveAlerts.tsx). Its parent in SiteHeader is the relative box the list hangs from.
 */
export function NotificationBell() {
  const pathname = usePathname();
  const { unread } = useNotices();
  const t = useT();
  // The list belongs to the page it was opened on, so it closes by itself on navigation.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    void refreshNotices();
  }, [pathname]);

  useEffect(() => {
    const onBack = () => document.visibilityState === 'visible' && void refreshNotices();
    document.addEventListener('visibilitychange', onBack);
    window.addEventListener('online', onBack);
    return () => {
      document.removeEventListener('visibilitychange', onBack);
      window.removeEventListener('online', onBack);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrapRef.current?.contains(e.target as Node) && setOpenOn(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpenOn(null);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="contents">
      <button
        ref={buttonRef}
        type="button"
        aria-label={unread > 0 ? t('{label}, {n} unread', { label: t('Updates'), n: unread }) : t('Updates')}
        aria-expanded={open}
        onClick={() => {
          setOpenOn(open ? null : pathname);
          if (!open) void refreshNotices();
        }}
        className="relative inline-flex h-9 w-9 flex-none items-center justify-center rounded-full bg-ink/[0.05] text-ink transition-[background-color,box-shadow,transform] duration-200 hover:bg-ink/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.98]"
      >
        <Bell aria-hidden className="h-4 w-4" />
        {unread > 0 && (
          <span aria-hidden="true" className="num absolute -right-1 -top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold leading-none text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <section aria-label={t('Updates')} className="motion-scale absolute right-0 top-[calc(100%+10px)] z-50 max-h-[min(440px,70vh)] w-[min(340px,calc(100vw-2.5rem))] origin-top-right overflow-y-auto overscroll-contain rounded-[8px] border border-sage-line bg-white p-4">
          <div className="flex min-h-10 items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-ink"><T>Updates</T></h2>
            <MarkAllRead />
          </div>
          <NoticeList onOpen={() => setOpenOn(null)} />
          <Link href="/me#updates" onClick={() => setOpenOn(null)} className="link-quiet mt-3 inline-block text-[13px]"><T>Open My board</T></Link>
        </section>
      )}
    </div>
  );
}

export default NotificationBell;
