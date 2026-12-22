'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { postJson } from '@/lib/client/api';
import { createClient } from '@/lib/supabase/client';

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (url: string, body?: unknown, method: 'POST' | 'DELETE' = 'POST', after?: (data: Record<string, unknown>) => void) => {
    setBusy(true);
    setError(null);
    const r = await postJson<Record<string, unknown>>(url, body, method);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (after) after(r.data);
    router.refresh();
  };
  return { busy, error, run };
}

function Err({ error }: { error: string | null }) {
  return error ? <p className="mt-1 text-xs text-danger" role="alert">{error}</p> : null;
}

export function StillAroundButton({ live }: { live: boolean }) {
  const a = useAction();
  return (
    <div>
      <button type="button" className="btn-secondary" data-live={live || undefined} disabled={a.busy} onClick={() => a.run('/api/intro/still-around')}>
        {a.busy ? 'Updating' : 'Still around'}
      </button>
      <Err error={a.error} />
    </div>
  );
}

export function SeatDecision({ requestId }: { requestId: string }) {
  const a = useAction();
  return (
    <div>
      <div className="flex gap-2">
        <button type="button" className="btn-secondary" disabled={a.busy} onClick={() => a.run(`/api/seats/${requestId}`, { approve: true })}>Approve</button>
        <button type="button" className="btn-secondary" disabled={a.busy} onClick={() => a.run(`/api/seats/${requestId}`, { approve: false })}>Decline</button>
      </div>
      <Err error={a.error} />
    </div>
  );
}

export function CancelMeetup({ tableId }: { tableId: string }) {
  const a = useAction();
  const [confirm, setConfirm] = useState(false);
  return (
    <div>
      {confirm ? (
        <span className="flex flex-wrap items-center gap-2 text-xs">
          Cancel this meetup?
          <button type="button" className="btn-quiet text-xs text-danger" disabled={a.busy} onClick={() => a.run(`/api/tables/${tableId}`, undefined, 'DELETE')}>Yes, cancel</button>
          <button type="button" className="btn-quiet text-xs" onClick={() => setConfirm(false)}>Keep it</button>
        </span>
      ) : (
        <button type="button" className="btn-quiet text-xs" onClick={() => setConfirm(true)}>Cancel meetup</button>
      )}
      <Err error={a.error} />
    </div>
  );
}

export function IntroResponse({ introId }: { introId: string }) {
  const router = useRouter();
  const a = useAction();
  return (
    <div>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn-secondary"
          disabled={a.busy}
          onClick={() => a.run(`/api/say-hi/${introId}`, { accept: true }, 'POST', (d) => d.pass_id && router.push(`/pass/${d.pass_id}`))}
        >
          Accept
        </button>
        <button type="button" className="btn-secondary" disabled={a.busy} onClick={() => a.run(`/api/say-hi/${introId}`, { accept: false })}>Decline</button>
      </div>
      <Err error={a.error} />
    </div>
  );
}

export function ManageLocalPass() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        className="btn-secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const r = await postJson<{ url: string }>('/api/stripe/portal');
          setBusy(false);
          if (!r.ok) return setError(r.error);
          window.location.assign(r.data.url);
        }}
      >
        {busy ? 'Opening' : 'Manage billing'}
      </button>
      <Err error={error} />
    </div>
  );
}

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn-quiet -ml-1"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await createClient().auth.signOut();
        window.location.assign('/');
      }}
    >
      Sign out
    </button>
  );
}
