'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { openChat } from '@/lib/client/chat';
import { chatPassId, noticeAge, noticeHref, type Notice } from '@/lib/board/notices';
import { dismissNotice, noticeServerState, noticeState, readAllNotices, readNotice, subscribeNotices } from '@/lib/client/notices';

export const useNotices = () => useSyncExternalStore(subscribeNotices, noticeState, noticeServerState);

/** The same rows in the header bell and in Updates on My board. Unread ones are bold with a dot; the cross dismisses one. */
export function NoticeList({ initial = [], onOpen }: { initial?: readonly Notice[]; onOpen?: () => void }) {
  const live = useNotices();
  const t = useT();
  const notices = live.loaded ? live.notices : initial;
  if (notices.length === 0) return <p className="mt-2 text-sm text-ink-soft"><T>Nothing new.</T></p>;
  return (
    <ul className="mt-2 divide-y divide-hairline/50">
      {notices.map((n) => (
        <li key={n.id} className="flex items-start gap-2 py-2.5 last:pb-0">
          <Link
            href={noticeHref(n)}
            onClick={(e) => {
              const chat = chatPassId(n.link_url);
              if (chat && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                openChat(chat);
              }
              void readNotice(n.id);
              onOpen?.();
            }}
            className="group flex min-w-0 flex-1 gap-2.5 rounded-[6px] text-sm"
          >
            <span aria-hidden="true" className={`mt-[7px] h-1.5 w-1.5 flex-none rounded-full ${n.is_read ? 'bg-transparent' : 'bg-accent'}`} />
            <span className="min-w-0">
              <span className={`block leading-snug group-hover:text-accent-strong ${n.is_read ? 'text-ink-soft' : 'font-semibold text-ink'}`}>
                {n.title}
                {!n.is_read && <span className="sr-only"> <T>(unread)</T></span>}
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                {n.description && `${n.description} `}
                <span className="num whitespace-nowrap" suppressHydrationWarning>{t(noticeAge(n.created_at))}</span>
              </span>
            </span>
          </Link>
          <button type="button" aria-label={t('Dismiss: {title}', { title: n.title })} onClick={() => void dismissNotice(n.id)} className="-mr-2 -mt-1.5 inline-flex h-9 w-9 flex-none items-center justify-center rounded-full text-muted transition-colors hover:bg-ink/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            <X aria-hidden className="h-3.5 w-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Shown only while something is unread. */
export function MarkAllRead({ initialUnread = 0 }: { initialUnread?: number }) {
  const live = useNotices();
  if ((live.loaded ? live.unread : initialUnread) === 0) return null;
  return (
    <button type="button" className="btn-quiet text-[13px]" onClick={() => void readAllNotices()}>
      <T>Mark all read</T>
    </button>
  );
}
