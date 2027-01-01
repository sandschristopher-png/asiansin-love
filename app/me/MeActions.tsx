'use client';

import { tNow } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { showBanner } from '@/lib/feedback/banner';
import { postJson } from '@/lib/client/api';
import { refreshNotices } from '@/lib/client/notices';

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
      <button type="button" className="btn-secondary" data-live={live || undefined} disabled={a.busy} onClick={() => a.run('/api/intro/still-around', undefined, 'POST', () => showBanner({ title: tNow('Your card is up for 7 more days') }))}>
        <T>{a.busy ? 'Updating' : 'Still around'}</T>
      </button>
      <Err error={a.error} />
    </div>
  );
}

/** While the meetup is full a request can wait or be declined; Approve comes back when a seat opens. */
export function SeatDecision({ requestId, full }: { requestId: string; full: boolean }) {
  const a = useAction();
  return (
    <div>
      <div className="flex items-center gap-3">
        {full ? (
          <span className="text-[13px] font-medium text-muted"><T>Waiting for a seat</T></span>
        ) : (
          <button type="button" className="btn-primary" disabled={a.busy} onClick={() => a.run(`/api/seats/${requestId}`, { approve: true }, 'POST', () => { showBanner({ title: tNow('Seat approved') }); void refreshNotices(); })}><T>Approve</T></button>
        )}
        <button type="button" className="btn-secondary" disabled={a.busy} onClick={() => a.run(`/api/seats/${requestId}`, { approve: false }, 'POST', () => void refreshNotices())}><T>Decline</T></button>
      </div>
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
          className="btn-primary"
          disabled={a.busy}
          onClick={() => a.run(`/api/say-hi/${introId}`, { accept: true }, 'POST', (d) => d.pass_id && router.push(`/pass/${d.pass_id}`))}
        >
          <T>Accept</T>
        </button>
        <button type="button" className="btn-secondary" disabled={a.busy} onClick={() => a.run(`/api/say-hi/${introId}`, { accept: false })}><T>Decline</T></button>
      </div>
      <Err error={a.error} />
    </div>
  );
}

export function RepeatMeetupButton({ tableId }: { tableId: string }) {
  const router = useRouter();
  const a = useAction();
  return (
    <div>
      <button
        type="button"
        className="btn-secondary"
        disabled={a.busy}
        onClick={() =>
          a.run(`/api/tables/${tableId}/repeat`, undefined, 'POST', (d) => {
            showBanner({ title: tNow('Meetup repeated for next week') });
            if (typeof d.id === 'string') router.push(`/meetups/${d.id}?posted=1`);
          })
        }
      >
        <T>{a.busy ? 'Repeating' : 'Repeat next week'}</T>
      </button>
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
        <T>{busy ? 'Opening' : 'Manage billing'}</T>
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
        await postJson('/api/auth/sign-out');
        window.location.assign('/');
      }}
    >
      <T>Sign out</T>
    </button>
  );
}
