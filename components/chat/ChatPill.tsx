'use client';

import { useT } from '@/lib/i18n/siteClient';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, m, useAnimationControls } from 'framer-motion';
import { ChevronUp, MessageSquare } from 'lucide-react';
import { ChatCount } from '@/components/chat/ChatButton';
import { useNotices } from '@/components/notifications/NoticeList';
import { chatUnread, lastChatId, openChat, useChatPreview } from '@/lib/client/chat';
import { readyChime } from '@/lib/client/chime';
import { refreshNotices } from '@/lib/client/notices';
import type { ActiveChat } from '@/lib/pass/chats';

/** The one place on the site with a soft overshoot: the pill bubbles in and pops when a message arrives. */
const BUBBLE = [0.34, 1.56, 0.64, 1] as const;
const LONGEST_TIMER_MS = 2 ** 31 - 1;
/** Label and preview trade places by width, so the pill grows and shrinks in one movement. */
const SWAP = { initial: { width: 0, opacity: 0 }, animate: { width: 'auto', opacity: 1 }, exit: { width: 0, opacity: 0 }, transition: { duration: 0.3 } } as const;

export function ChatPill({ chats, hidden }: { chats: readonly ActiveChat[]; hidden: boolean }) {
  useEffect(() => readyChime(), []);

  // The pill goes when the last meetup ends, also on a page that just stays open.
  const next = Math.min(...chats.map((c) => Date.parse(c.ends_at)));
  useEffect(() => {
    const id = window.setTimeout(() => void refreshNotices(), Math.min(LONGEST_TIMER_MS, Math.max(1000, next - Date.now() + 1000)));
    return () => window.clearTimeout(id);
  }, [next]);
  // A pass page has its own Group chat button, so there the pill only speaks up for another meetup with unread messages.
  const { notices } = useNotices();
  const here = /^\/pass\/([^/]+)/.exec(usePathname() ?? '')?.[1];
  const shown = chats.some((c) => c.id === here) ? chats.filter((c) => c.id !== here && chatUnread(notices, c.id) > 0) : chats;
  return <AnimatePresence>{!hidden && shown.length > 0 && <Pill key="pill" chats={shown} />}</AnimatePresence>;
}

function Pill({ chats }: { chats: readonly ActiveChat[] }) {
  const { notices } = useNotices();
  const latest = useChatPreview();
  const preview = latest && chats.some((c) => c.id === latest.passId) ? latest : null;
  const pop = useAnimationControls();
  const t = useT();
  const dragged = useRef(false);

  // It opens the chat it is showing: the new message, then whatever is unread, then the last one opened, then the soonest.
  const chat = chats.find((c) => c.id === preview?.passId) ?? chats.find((c) => chatUnread(notices, c.id) > 0) ?? chats.find((c) => c.id === lastChatId()) ?? chats[0];
  const unread = chats.reduce((n, c) => n + chatUnread(notices, c.id), 0);
  const shownId = preview?.id;
  const name = `${t('Group chat')}: ${chat.title}`;

  useEffect(() => {
    if (!shownId) return;
    void pop.start({ scale: [1, 1.06, 1], transition: { duration: 0.45, ease: BUBBLE } });
  }, [pop, shownId]);

  return (
    <div className="chat-dock">
      <p className="sr-only" role="status">{preview?.text}</p>
      <m.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.85, opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.45, ease: BUBBLE, opacity: { duration: 0.2 } }}>
        <m.button
          type="button"
          aria-haspopup="dialog"
          aria-label={unread > 0 ? t('{label}, {n} unread', { label: name, n: unread }) : name}
          className="flex h-12 max-w-[calc(100vw-2.5rem)] cursor-pointer select-none items-center gap-2.5 rounded-full border border-sage-line bg-card px-4 text-[14px] font-semibold text-ink transition-colors hover:border-accent hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          animate={pop}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.35, bottom: 0 }}
          onDragStart={() => {
            dragged.current = true;
          }}
          onDragEnd={(_, info) => {
            if (info.offset.y < -24 || info.velocity.y < -300) openChat(chat.id);
            // The click that ends a drag arrives after this.
            window.setTimeout(() => {
              dragged.current = false;
            }, 60);
          }}
          onClick={() => !dragged.current && openChat(chat.id)}
        >
          <MessageSquare aria-hidden className="h-[18px] w-[18px] flex-none text-accent" />
          <span className="flex min-w-0">
            <AnimatePresence initial={false}>
              {preview ? (
                <m.span key={preview.id} {...SWAP} className="max-w-[min(17rem,calc(100vw-10rem))] overflow-hidden text-ellipsis whitespace-nowrap font-medium">{preview.text}</m.span>
              ) : (
                <m.span key="title" {...SWAP} className="max-w-[10rem] overflow-hidden text-ellipsis whitespace-nowrap">{chat.title}</m.span>
              )}
            </AnimatePresence>
          </span>
          <ChatCount n={unread} />
          <ChevronUp aria-hidden className="h-4 w-4 flex-none text-muted" />
        </m.button>
      </m.div>
    </div>
  );
}
