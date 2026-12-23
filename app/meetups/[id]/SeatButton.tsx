'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FieldBubble, useFieldBubble } from '@/components/feedback/FieldBubble';
import { LeaveSeat } from '@/components/board/SeatChanges';
import { showBanner } from '@/lib/feedback/banner';
import { postJson } from '@/lib/client/api';

export type SeatState = 'anon' | 'host' | 'none' | 'pending' | 'approved' | 'declined' | 'full' | 'waitlisted';

/** Ask for a seat, join the waitlist or withdraw with instant optimistic feedback. Signed-out visitors go to /join and return here. */
export function SeatButton({ tableId, initial, passId, full, waitlistOpen, canLeave }: { tableId: string; initial: SeatState; passId: string | null; full: boolean; waitlistOpen: number; canLeave: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<SeatState>(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const { nudge, show } = useFieldBubble<'card'>();

  const wait = async () => {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    const r = await postJson(`/api/tables/${tableId}/waitlist`);
    setBusy(false);
    if (r.ok) {
      showBanner({ title: 'You are on the waitlist' });
      return setState('waitlisted');
    }
    if (r.code === 'INTRO_CARD_REQUIRED') return show('card', 'Post your intro card on My board first, then come back for the waitlist.');
    setMsg(r.error);
    if (r.code === 'WAITLIST_FULL' || r.code === 'WAITLIST_NOT_OPEN') router.refresh();
  };

  const ask = async () => {
    if (busy) return;
    const prev = state;
    setBusy(true);
    setMsg(null);
    setState('pending');
    const r = await postJson(`/api/tables/${tableId}/seat`);
    setBusy(false);
    if (!r.ok) {
      setState(prev);
      if (r.code === 'INTRO_CARD_REQUIRED') show('card', 'Post your intro card on My board first, then come back for a seat.');
      else setMsg(r.error);
    } else showBanner({ title: 'Seat requested' });
  };

  const withdraw = async () => {
    if (busy) return;
    const prev = state;
    setBusy(true);
    setMsg(null);
    setState(full ? 'full' : 'none');
    const r = await postJson(`/api/tables/${tableId}/seat`, undefined, 'DELETE');
    setBusy(false);
    if (!r.ok) {
      setState(prev);
      setMsg(r.error);
    } else router.refresh();
  };

  return (
    <FieldBubble field="card" nudge={nudge} className="space-y-2">
      {state === 'anon' && (
        <Link href={`/join?returnTo=${encodeURIComponent(`/meetups/${tableId}`)}`} prefetch={true} className="btn-primary w-full justify-center">
          {full ? 'Join for the waitlist' : 'Join to ask for a seat'}
        </Link>
      )}
      {state === 'host' && (
        <Link href="/me#requests" prefetch={true} className="btn-primary w-full justify-center">
          You are hosting: see requests
        </Link>
      )}
      {state === 'none' && (
        <button type="button" className="btn-primary w-full justify-center" disabled={busy} onClick={ask}>
          Ask for a seat
        </button>
      )}
      {state === 'pending' && (
        <>
          <div className="post-confirm flex items-start gap-3 p-3.5 text-sm text-ink" role="status">
            <span className="post-confirm-badge mt-0.5" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                <path d="M4.5 10.5L8.2 14.2L15.5 6.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <p className="post-confirm-copy leading-relaxed">
              {full
                ? 'This meetup is full right now. Your request stays with the host in case a seat opens.'
                : 'Seat requested. The host sees your intro card and decides. Nothing else is shared until they approve.'}
            </p>
          </div>
          <button type="button" className="btn-secondary w-full justify-center" disabled={busy} onClick={withdraw}>
            Withdraw request
          </button>
        </>
      )}
      {state === 'approved' && (
        <>
          <Link href={passId ? `/pass/${passId}` : '/me'} prefetch={true} className="btn-primary w-full justify-center">
            Open your meetup pass
          </Link>
          {canLeave && <LeaveSeat tableId={tableId} />}
        </>
      )}
      {state === 'declined' && <p className="surface p-3 text-sm text-ink-soft">The host could not fit you in this time. Other meetups are open this week.</p>}
      {state === 'full' &&
        (waitlistOpen > 0 ? (
          <>
            <button type="button" className="btn-primary w-full justify-center" disabled={busy} onClick={wait}>
              {busy ? 'Joining' : 'Join the waitlist'}
            </button>
            <p className="text-sm leading-relaxed text-ink-soft">
              This meetup is full. {waitlistOpen === 1 ? '1 waitlist spot is' : `${waitlistOpen} waitlist spots are`} open. If a guest gives up a seat, the host sees your request.
            </p>
          </>
        ) : (
          <p className="text-sm leading-relaxed text-ink-soft">This meetup and its waitlist are full. Other meetups are open this week.</p>
        ))}
      {state === 'waitlisted' && (
        <>
          <p className="motion-fade text-sm leading-relaxed text-ink" role="status">
            <span className="font-semibold">You are on the waitlist.</span> If a guest gives up a seat, the host sees your request and decides. We will put it in Updates on My board.
          </p>
          <button type="button" className="btn-secondary w-full justify-center" disabled={busy} onClick={withdraw}>
            Leave the waitlist
          </button>
        </>
      )}
      {msg && (
        <p className="motion-fade text-sm text-danger" role="alert">
          {msg}
        </p>
      )}
    </FieldBubble>
  );
}
