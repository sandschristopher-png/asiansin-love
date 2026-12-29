'use client';

import { useT } from '@/lib/i18n/siteClient';
import { MessageSquare } from 'lucide-react';
import { useNotices } from '@/components/notifications/NoticeList';
import { chatUnread, openChat } from '@/lib/client/chat';

/** How many messages are waiting, in mint. The button around it says the number for screen readers. */
export function ChatCount({ n }: { n: number }) {
  if (n === 0) return null;
  return (
    <span aria-hidden="true" className="num inline-flex h-[18px] min-w-[18px] flex-none items-center justify-center rounded-full bg-button-mint px-1 text-[11px] font-semibold leading-none text-ink">
      {n > 9 ? '9+' : n}
    </span>
  );
}

/** Opens a meetup's chat over the page, with how many messages are waiting. */
export function ChatButton({ passId, label = 'Group chat', className = '' }: { passId: string; label?: string; className?: string }) {
  const unread = chatUnread(useNotices().notices, passId);
  const t = useT();
  return (
    <button type="button" className={`btn-secondary ${className}`} aria-haspopup="dialog" aria-label={unread > 0 ? t('{label}, {n} unread', { label: t(label), n: unread }) : undefined} onClick={() => openChat(passId)}>
      <MessageSquare aria-hidden className="h-4 w-4" /> {t(label)}
      <ChatCount n={unread} />
    </button>
  );
}
