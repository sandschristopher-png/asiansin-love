'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, m } from 'framer-motion';
import { FieldBubble, useFieldBubble } from '@/components/feedback/FieldBubble';
import { EASE } from '@/components/motion/MotionProvider';
import { LeaveSeat } from '@/components/board/SeatChanges';
import { ReportButton } from '@/components/safety/ReportButton';
import { postJson } from '@/lib/client/api';
import { readPassNotices } from '@/lib/client/notices';
import { LIMITS } from '@/lib/markets';
import type { PassViewProps } from './PassView';

const QUICK = ['On my way', '5 min late'];
/** Live alerts bring a message in at once. This catches one that arrived while the connection was down. */
const CATCH_UP_MS = 30_000;

/**
 * One thread for the host and the approved guests of a meetup, with the place, time and check-ins pinned above it. Plain
 * text only. An intro pass (two people) shows the same thread as Notes. Closed chats stay readable.
 */
export function GroupChat({ passId, me, kind, notes, chatClosed, place, window: when, people, phase, leaveTableId, downToTwo }: PassViewProps) {
  const router = useRouter();
  const group = kind === 'table';
  const [body, setBody] = useState('');
  const [sending, setSending] = useState<string | null>(null);
  const { nudge, show, clear } = useFieldBubble<'note'>();
  const listRef = useRef<HTMLUListElement>(null);
  const last = notes.at(-1)?.id;

  // The newest message is in view, and opening the pass clears the notices that lead here.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
    const read = () => document.visibilityState === 'visible' && void readPassNotices(passId);
    read();
    document.addEventListener('visibilitychange', read);
    return () => document.removeEventListener('visibilitychange', read);
  }, [last, passId]);

  useEffect(() => {
    if (chatClosed) return;
    const refresh = () => document.visibilityState === 'visible' && router.refresh();
    const id = window.setInterval(refresh, CATCH_UP_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [chatClosed, router]);

  const send = async (text: string, typed: boolean) => {
    if (sending || !text.trim()) return;
    setSending(text);
    clear();
    const r = await postJson<{ masked: boolean }>(`/api/pass/${passId}/notes`, { body: text });
    setSending(null);
    if (!r.ok) {
      show('note', r.error);
      if (r.code === 'CHAT_ARCHIVED') router.refresh();
      return;
    }
    if (typed) setBody('');
    if (r.data.masked) show('note', 'Contact details were masked');
    router.refresh();
  };

  const arrived = people.filter((x) => x.checked_in).length;
  return (
    <section id="notes" className="card scroll-mt-24 p-5" aria-label={group ? 'Group chat' : 'Notes'}>
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-lg font-semibold">{group ? 'Group chat' : 'Notes'}</h2>
        {leaveTableId && !downToTwo && <LeaveSeat tableId={leaveTableId} onLeft={() => router.push('/me')} />}
      </div>
      {group && (
        <div className="mt-2 rounded-[8px] bg-accent-tint px-3.5 py-3 text-[13px] leading-relaxed text-ink-soft">
          <p className="font-semibold text-ink">{place}</p>
          <p className="num">
            {when && `${when.day}, ${when.times}. `}
            {phase === 'before' ? 'Check-in opens when it starts.' : `${arrived} of ${people.length} checked in.`}
          </p>
        </div>
      )}
      <ul ref={listRef} tabIndex={0} aria-label="Messages" className="mt-4 max-h-[420px] space-y-3 overflow-y-auto overscroll-contain rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        {notes.length === 0 && <li className="text-sm text-ink-soft">{group ? 'No messages yet. Only the host and approved guests can read this.' : 'No notes yet.'}</li>}
        {/* Messages already here stay put; one that arrives or is sent fades in and glides up. */}
        <AnimatePresence initial={false}>
          {notes.map((n) => {
            const mine = n.sender_id === me;
            return (
              <m.li key={n.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: EASE }} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[85%] rounded-[8px] px-3 py-2 text-sm text-ink ${mine ? 'bg-button-mint' : 'border border-hairline bg-white'}`}>
                  <p className="whitespace-pre-wrap break-words">{n.body}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="py-1">
                    {!mine && <span className="font-semibold text-ink">{n.name} </span>}
                    <span className="num">{n.time}</span>
                  </span>
                  {!mine && <ReportButton kind="pass_note" target={n.id} memberLabel={n.name} quiet />}
                </div>
              </m.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {chatClosed ? (
        <p className="mt-4 border-t border-hairline/50 pt-3 text-sm text-muted">{group ? 'This chat is archived. You can still read it and report a message.' : 'This thread is closed.'}</p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(body, true);
          }}
          className="mt-4 space-y-3 border-t border-hairline/50 pt-4"
        >
          {group && (
            <div className="flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button key={q} type="button" className="btn-secondary h-9 px-4 text-[13px]" disabled={sending !== null} onClick={() => void send(q, false)}>
                  {sending === q ? 'Sending' : q}
                </button>
              ))}
            </div>
          )}
          <FieldBubble field="note" nudge={nudge}>
            <div className="flex items-end gap-2">
              <label className="block min-w-0 flex-1">
                <span className="sr-only">{group ? 'Message the group' : 'Write a note'}</span>
                <textarea
                  className="field block min-h-[44px] resize-none"
                  rows={1}
                  value={body}
                  maxLength={LIMITS.passNote}
                  onChange={(e) => {
                    setBody(e.target.value);
                    clear('note');
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || !window.matchMedia('(pointer: fine)').matches) return;
                    e.preventDefault();
                    void send(body, true);
                  }}
                  placeholder={group ? 'Message the group' : 'I am at the window table, blue cap.'}
                />
              </label>
              <button type="submit" className="btn-primary mb-0.5 flex-none" disabled={sending !== null || !body.trim()}>
                {sending !== null && sending === body ? 'Sending' : 'Send'}
              </button>
            </div>
          </FieldBubble>
        </form>
      )}
    </section>
  );
}
