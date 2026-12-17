'use client';

import Link from 'next/link';
import { useState } from 'react';
import { postJson } from '@/lib/client/api';

export type SeatState = 'anon' | 'host' | 'none' | 'pending' | 'approved' | 'declined' | 'full';

/** Ask for a seat / withdraw. Signed-out visitors are sent to /join and brought back here. */
export function SeatButton({ tableId, initial, passId }: { tableId: string; initial: SeatState; passId: string | null }) {
  const [state, setState] = useState<SeatState>(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const ask = async () => {
    setBusy(true);
    setMsg(null);
    const r = await postJson(`/api/tables/${tableId}/seat`);
    setBusy(false);
    if (!r.ok) {
      if (r.code === 'INTRO_CARD_REQUIRED') setMsg('Post your Intro Card on My board first, then come back for a seat.');
      else setMsg(r.error);
      return;
    }
    setState('pending');
  };
  const withdraw = async () => {
    setBusy(true);
    const r = await postJson(`/api/tables/${tableId}/seat`, undefined, 'DELETE');
    setBusy(false);
    if (r.ok) setState('none');
    else setMsg(r.error);
  };

  return (
    <div className="space-y-2">
      {state === 'anon' && (
        <Link href={`/join?returnTo=${encodeURIComponent(`/meetups/${tableId}`)}`} className="btn-primary w-full justify-center">
          Join to ask for a seat
        </Link>
      )}
      {state === 'host' && (
        <Link href="/me#requests" className="btn-primary w-full justify-center">
          You are hosting: see requests
        </Link>
      )}
      {state === 'none' && (
        <button type="button" className="btn-primary w-full justify-center" disabled={busy} onClick={ask}>
          {busy ? 'Sending' : 'Ask for a seat'}
        </button>
      )}
      {state === 'pending' && (
        <>
          <p className="surface p-3 text-sm text-ink" role="status">
            Seat requested. The host sees your Intro Card and decides. Nothing else is shared until they approve.
          </p>
          <button type="button" className="btn-secondary w-full justify-center" disabled={busy} onClick={withdraw}>
            Withdraw request
          </button>
        </>
      )}
      {state === 'approved' && (
        <Link href={passId ? `/pass/${passId}` : '/me'} className="btn-primary w-full justify-center">
          Open your Meetup Pass
        </Link>
      )}
      {state === 'declined' && <p className="surface p-3 text-sm text-ink-soft">The host could not fit you in this time. Other meetups are open this week.</p>}
      {state === 'full' && <p className="surface p-3 text-sm text-ink-soft">This meetup is full.</p>}
      {msg && (
        <p className="text-sm text-danger" role="alert">
          {msg}
        </p>
      )}
    </div>
  );
}
