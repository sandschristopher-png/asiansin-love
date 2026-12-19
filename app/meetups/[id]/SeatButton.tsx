'use client';

import Link from 'next/link';
import { useState } from 'react';
import { postJson } from '@/lib/client/api';

export type SeatState = 'anon' | 'host' | 'none' | 'pending' | 'approved' | 'declined' | 'full';

/** Ask for a seat / withdraw with instant optimistic feedback. Signed-out visitors go to /join and return here. */
export function SeatButton({ tableId, initial, passId }: { tableId: string; initial: SeatState; passId: string | null }) {
  const [state, setState] = useState<SeatState>(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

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
      if (r.code === 'INTRO_CARD_REQUIRED') setMsg('Post your Intro Card on My board first, then come back for a seat.');
      else setMsg(r.error);
    }
  };

  const withdraw = async () => {
    if (busy) return;
    const prev = state;
    setBusy(true);
    setMsg(null);
    setState('none');
    const r = await postJson(`/api/tables/${tableId}/seat`, undefined, 'DELETE');
    setBusy(false);
    if (!r.ok) {
      setState(prev);
      setMsg(r.error);
    }
  };

  return (
    <div className="space-y-2">
      {state === 'anon' && (
        <Link href={`/join?returnTo=${encodeURIComponent(`/meetups/${tableId}`)}`} prefetch={true} className="btn-primary w-full justify-center">
          Join to ask for a seat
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
              Seat requested. The host sees your Intro Card and decides. Nothing else is shared until they approve.
            </p>
          </div>
          <button type="button" className="btn-secondary w-full justify-center" disabled={busy} onClick={withdraw}>
            Withdraw request
          </button>
        </>
      )}
      {state === 'approved' && (
        <Link href={passId ? `/pass/${passId}` : '/me'} prefetch={true} className="btn-primary w-full justify-center">
          Open your Meetup Pass
        </Link>
      )}
      {state === 'declined' && <p className="surface p-3 text-sm text-ink-soft">The host could not fit you in this time. Other meetups are open this week.</p>}
      {state === 'full' && <p className="surface p-3 text-sm text-ink-soft">This meetup is full.</p>}
      {msg && (
        <p className="motion-fade text-sm text-danger" role="alert">
          {msg}
        </p>
      )}
    </div>
  );
}
