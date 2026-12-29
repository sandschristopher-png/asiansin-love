'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, m, useDragControls } from 'framer-motion';
import { ArrowLeftRight, Volume2, VolumeX, X } from 'lucide-react';
import { ChatCount } from '@/components/chat/ChatButton';
import { FieldBubble, useFieldBubble } from '@/components/feedback/FieldBubble';
import { EASE } from '@/components/motion/MotionProvider';
import { ReportButton } from '@/components/safety/ReportButton';
import { postJson } from '@/lib/client/api';
import { useNotices } from '@/components/notifications/NoticeList';
import { chatUnread, closeChat, onChatArrived, openChat } from '@/lib/client/chat';
import { setChatMuted, tapFeedback, useChatMuted } from '@/lib/client/chime';
import { readPassNotices } from '@/lib/client/notices';
import { LIMITS } from '@/lib/markets';
import type { ChatThread } from '@/lib/pass/thread';

const QUICK = ['On my way', '5 min late'];
/** Live alerts bring a message in at once. This catches one that arrived while the connection was down. */
const CATCH_UP_MS = 30_000;
const HEADER_BUTTON = 'inline-flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-ink/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';
const PHONE = '(max-width: 639px)';
/** Half-written messages survive closing the drawer by accident, until the page is reloaded. */
const drafts = new Map<string, string>();

const usePhone = () =>
  useSyncExternalStore(
    (l) => {
      const q = window.matchMedia(PHONE);
      q.addEventListener('change', l);
      return () => q.removeEventListener('change', l);
    },
    () => window.matchMedia(PHONE).matches,
    () => false
  );

/** A bottom sheet over a dimmed page on phones; from 640px a small panel where the pill was, with the page still usable. */
export function ChatDrawer({ passId }: { passId: string | null }) {
  const phone = usePhone();
  return (
    <>
      <AnimatePresence>
        {passId && phone && (
          <m.div key="dim" className="chat-dim" aria-hidden="true" onClick={closeChat} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait">{passId && <ChatPanel key={passId} passId={passId} phone={phone} />}</AnimatePresence>
    </>
  );
}

function ChatPanel({ passId, phone }: { passId: string; phone: boolean }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  const { thread, error, reload } = useThread(passId);
  const group = thread?.kind !== 'intro';
  const muted = useChatMuted();
  const t = useT();
  const Speaker = muted ? VolumeX : Volume2;

  // Focus moves in, and back to the button that opened the chat.
  useEffect(() => {
    const from = document.activeElement;
    panelRef.current?.focus({ preventScroll: true });
    return () => {
      if (from instanceof HTMLElement && from.isConnected) from.focus({ preventScroll: true });
    };
  }, []);

  // Escape closes it, and so does the Android back button. A report sheet open on top closes first.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]') && closeChat();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // On phones the page behind cannot be reached, and the sheet stays above the on-screen keyboard.
  useEffect(() => {
    if (!phone) return;
    const behind = document.querySelectorAll<HTMLElement>('body > header, #main, body > footer');
    behind.forEach((el) => (el.inert = true));
    const vv = window.visualViewport;
    const fit = () => {
      const el = panelRef.current;
      if (!vv || !el || vv.scale > 1.01) return;
      el.style.setProperty('--view', `${vv.height}px`);
      const keyboard = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      el.style.setProperty('--keyboard', `${keyboard}px`);
      el.style.setProperty('--share', keyboard > 80 ? '0.96' : '0.7');
    };
    fit();
    vv?.addEventListener('resize', fit);
    vv?.addEventListener('scroll', fit);
    return () => {
      behind.forEach((el) => (el.inert = false));
      vv?.removeEventListener('resize', fit);
      vv?.removeEventListener('scroll', fit);
    };
  }, [phone]);

  return (
    <m.div
      ref={panelRef}
      role="dialog"
      aria-modal={phone || undefined}
      aria-label={t(group ? 'Group chat' : 'Notes')}
      tabIndex={-1}
      className="chat-panel"
      onWheel={(e) => e.stopPropagation()}
      drag={phone ? 'y' : false}
      dragListener={false}
      dragControls={drag}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 1 }}
      onDragEnd={(_, info) => (info.offset.y > 90 || info.velocity.y > 500) && closeChat()}
      initial={phone ? { y: '100%' } : { y: 32, scale: 0.94, opacity: 0 }}
      animate={{ y: 0, scale: 1, opacity: 1 }}
      exit={{ ...(phone ? { y: '100%' } : { y: 32, scale: 0.94, opacity: 0 }), transition: { duration: 0.2, ease: EASE } }}
      transition={{ duration: 0.28, ease: EASE }}
    >
      <header className="relative flex flex-none touch-none items-center gap-2 border-b border-hairline/50 pb-2 pl-5 pr-2 pt-5 sm:touch-auto sm:pt-2" onPointerDown={(e) => phone && drag.start(e)}>
        <span aria-hidden="true" className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-sage-line sm:hidden" />
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-ink"><T>{group ? 'Group chat' : 'Notes'}</T></h2>
          {thread && <p className="truncate text-[13px] text-muted">{group ? thread.title : t(thread.title)}</p>}
        </div>
        <Switcher passId={passId} />
        <div className="flex flex-none" onPointerDown={(e) => e.stopPropagation()}>
          <button type="button" aria-label={t('Mute message sound')} title={t(muted ? 'Sound is off' : 'Sound is on')} aria-pressed={muted} onClick={() => setChatMuted(!muted)} className={HEADER_BUTTON}>
            <Speaker aria-hidden className="h-[18px] w-[18px]" />
          </button>
          <button type="button" aria-label={t('Close chat')} onClick={closeChat} className={HEADER_BUTTON}>
            <X aria-hidden className="h-5 w-5" />
          </button>
        </div>
      </header>
      {thread ? (
        <Thread passId={passId} thread={thread} group={group} reload={reload} />
      ) : (
        <div className="flex-1 p-5 text-sm text-ink-soft" role="status">
          {error ? (
            <>
              <p>{t(error.text)}</p>
              {error.retry && <button type="button" className="btn-secondary mt-4" onClick={() => void reload()}><T>Try again</T></button>}
            </>
          ) : (
            t('Loading messages')
          )}
        </div>
      )}
    </m.div>
  );
}

/** Only with two or more active meetups: a small pill that lists them, with what is waiting in the others. */
function Switcher({ passId }: { passId: string }) {
  const { chats, notices } = useNotices();
  const t = useT();
  const [open, setOpen] = useState(false);
  if (chats.length < 2) return null;
  const elsewhere = chats.reduce((n, c) => (c.id === passId ? n : n + chatUnread(notices, c.id)), 0);
  return (
    <div onPointerDown={(e) => e.stopPropagation()} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-label={elsewhere > 0 ? t('Switch chat, {n} unread in other meetups', { n: elsewhere }) : t('Switch chat')}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-sage-line bg-card px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        onClick={() => setOpen(!open)}
      >
        <ArrowLeftRight aria-hidden className="h-3.5 w-3.5 text-accent" /> <T>Switch</T>
        <ChatCount n={elsewhere} />
      </button>
      {open && (
        <ul className="motion-scale absolute right-3 top-full z-10 w-[min(300px,calc(100%-1.5rem))] origin-top-right rounded-[8px] border border-sage-line bg-card p-1.5">
          {chats.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                aria-current={c.id === passId || undefined}
                className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-[6px] px-3 py-2 text-left text-sm text-ink hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${c.id === passId ? 'font-semibold' : ''}`}
                onClick={() => {
                  setOpen(false);
                  openChat(c.id);
                }}
              >
                <span className="min-w-0 truncate">{c.title}</span>
                <ChatCount n={c.id === passId ? 0 : chatUnread(notices, c.id)} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The thread, kept fresh while it is on screen. Seeing a message marks it read. */
function useThread(passId: string) {
  const [thread, setThread] = useState<ChatThread | null>(null);
  const [error, setError] = useState<{ text: string; retry: boolean } | null>(null);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const turn = ++latest.current;
    const res = await fetch(`/api/pass/${passId}/chat`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) }).catch(() => null);
    const next = res?.ok ? ((await res.json().catch(() => null)) as ChatThread | null) : null;
    // A slower, older answer never replaces a newer one.
    if (turn !== latest.current) return;
    if (next) {
      setThread(next);
      setError(null);
    } else if (res && (res.status === 401 || res.status === 403 || res.status === 404)) {
      setThread(null);
      setError({ text: 'This chat is only open to the host and approved guests.', retry: false });
    } else {
      setError({ text: 'Could not load the chat. Check your connection.', retry: true });
    }
  }, [passId]);

  useEffect(() => {
    const look = () => document.visibilityState === 'visible' && void reload();
    look();
    const id = window.setInterval(look, CATCH_UP_MS);
    const off = onChatArrived(look);
    document.addEventListener('visibilitychange', look);
    return () => {
      off();
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', look);
    };
  }, [reload]);

  // Nothing is marked read until the messages are really on screen.
  const newest = thread ? thread.messages.at(-1)?.id ?? 'none' : null;
  useEffect(() => {
    if (newest) void readPassNotices('chat', passId);
  }, [newest, passId]);

  return { thread, error, reload };
}

/**
 * One thread for the host and the approved guests of a meetup, with the place and time pinned above it. Plain
 * text only. An intro pass (two people) shows the same thread as Notes. Closed chats stay readable.
 */
function Thread({ passId, thread, group, reload }: { passId: string; thread: ChatThread; group: boolean; reload: () => Promise<void> }) {
  const [body, setBody] = useState(() => drafts.get(passId) ?? '');
  const [sending, setSending] = useState<string | null>(null);
  const { nudge, show, clear } = useFieldBubble<'note'>();
  const listRef = useRef<HTMLUListElement>(null);
  const pinned = useRef(true);
  /** On touch screens, the message whose report flag is showing. */
  const [picked, setPicked] = useState<string | null>(null);
  const { messages } = thread;
  const t = useT();
  const last = messages.at(-1);

  const write = (text: string) => {
    setBody(text);
    if (text) drafts.set(passId, text);
    else drafts.delete(passId);
  };

  // The newest message stays in view, also when the keyboard opens, unless someone has scrolled up to read.
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (last?.mine) pinned.current = true;
    const toEnd = () => pinned.current && el.scrollTo({ top: el.scrollHeight });
    toEnd();
    const seen = new ResizeObserver(toEnd);
    seen.observe(el);
    return () => seen.disconnect();
  }, [last?.id, last?.mine]);

  const send = async (text: string, typed: boolean) => {
    if (sending || !text.trim()) return;
    setSending(text);
    clear();
    const r = await postJson<{ masked: boolean }>(`/api/pass/${passId}/notes`, { body: text });
    setSending(null);
    if (!r.ok) {
      show('note', r.error);
      if (r.code === 'CHAT_ARCHIVED') void reload();
      return;
    }
    if (typed) write('');
    if (r.data.masked) show('note', t('Contact details were masked'));
    void reload();
  };

  return (
    <>
      {group && (
        <p className="flex flex-none gap-1.5 bg-accent-tint px-5 py-2 text-[13px] text-ink-soft">
          <span className="truncate font-semibold text-ink">{thread.place}</span>
          {thread.when && <span className="num flex-none">· {t(thread.when)}</span>}
        </p>
      )}
      <ul
        ref={listRef}
        tabIndex={0}
        aria-label={t('Messages')}
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        {messages.length === 0 && <li className="text-sm text-ink-soft"><T>{group ? 'No messages yet. Only the host and approved guests can read this.' : 'No notes yet.'}</T></li>}
        {/* Messages already here stay put; one that arrives or is sent fades in and glides up. */}
        <AnimatePresence initial={false}>
          {messages.map((n) => (
            <m.li key={n.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: EASE }} className={n.day || n.first ? 'mt-4 first:mt-0' : 'mt-1'}>
              {n.day && <p className="num mb-3 text-center text-xs text-muted">{t(n.day)}</p>}
              {n.first && !n.mine && <p className="mb-1 text-xs font-semibold text-ink">{n.name}</p>}
              <div className="chat-row" data-mine={n.mine || undefined} data-picked={picked === n.id || undefined}>
                <p className={`max-w-[80%] whitespace-pre-wrap break-words rounded-[8px] px-3 py-2 text-sm text-ink ${n.mine ? 'bg-button-mint' : 'bg-canvas'}`} onClick={() => !n.mine && setPicked(picked === n.id ? null : n.id)}>
                  {n.body}
                </p>
                {!n.mine && <ReportButton kind="pass_note" target={n.id} memberLabel={n.name} iconOnly onDone={() => void reload()} />}
              </div>
              {n.time && <p className={`num mt-1 text-xs text-muted ${n.mine ? 'text-right' : ''}`}>{t(n.time)}</p>}
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
      {thread.closed ? (
        <p className="flex-none border-t border-hairline/50 px-5 pt-3 text-sm text-muted chat-foot"><T>{group ? 'This chat is archived. You can still read it and report a message.' : 'This thread is closed.'}</T></p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            tapFeedback();
            void send(body, true);
          }}
          className="chat-foot flex-none space-y-3 border-t border-hairline/50 px-5 pt-3"
        >
          {group && (
            <div className="flex flex-wrap gap-2">
              {QUICK.map((k) => t(k)).map((q) => (
                <button key={q} type="button" className="btn-secondary h-9 px-4 text-[13px]" disabled={sending !== null} onClick={() => void send(q, false)}>
                  {sending === q ? t('Sending') : q}
                </button>
              ))}
            </div>
          )}
          <FieldBubble field="note" nudge={nudge}>
            <div className="flex items-end gap-2">
              <label className="block min-w-0 flex-1">
                <span className="sr-only"><T>{group ? 'Message the group' : 'Write a note'}</T></span>
                <textarea
                  className="field block min-h-[44px] resize-none"
                  rows={1}
                  value={body}
                  maxLength={LIMITS.passNote}
                  onChange={(e) => {
                    write(e.target.value);
                    clear('note');
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || !window.matchMedia('(pointer: fine)').matches) return;
                    e.preventDefault();
                    void send(body, true);
                  }}
                  placeholder={t(group ? 'Message the group' : 'I am at the window table, blue cap.')}
                />
              </label>
              <button type="submit" className="btn-primary mb-0.5 flex-none" disabled={sending !== null || !body.trim()}>
                <T>{sending !== null && sending === body ? 'Sending' : 'Send'}</T>
              </button>
            </div>
          </FieldBubble>
        </form>
      )}
    </>
  );
}
