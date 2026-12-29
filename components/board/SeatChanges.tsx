'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { postJson } from '@/lib/client/api';
import { openChat } from '@/lib/client/chat';
import { refreshNotices } from '@/lib/client/notices';
import { bookableDates, isBookable } from '@/lib/board/expiry';
import { fmtDate, slotTimes } from '@/lib/board/format';
import { TIME_SLOTS, type CitySlug, type TimeSlot } from '@/lib/markets';

/** One plain text action that asks once before it runs. Shared by giving up a seat and cancelling a meetup. */
function ConfirmAction({ label, question, yes, no, onYes }: { label: string; question: string; yes: string; no: string; onYes: () => Promise<string | null> }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      {asking ? (
        <div className="motion-fade space-y-3">
          <p className="text-sm leading-relaxed text-ink"><T>{question}</T></p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError(null);
                const err = await onYes();
                setBusy(false);
                if (err) setError(err);
                else setAsking(false);
              }}
            >
              <T>{busy ? 'One moment' : yes}</T>
            </button>
            <button type="button" className="btn-quiet px-3 text-sm" disabled={busy} onClick={() => setAsking(false)}><T>{no}</T></button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn-quiet text-sm" onClick={() => setAsking(true)}><T>{label}</T></button>
      )}
      {error && <p className="motion-fade mt-2 text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}

/** A guest gives up an approved seat. `onLeft` runs after it worked. */
export function LeaveSeat({ tableId, onLeft }: { tableId: string; onLeft?: () => void }) {
  const router = useRouter();
  return (
    <ConfirmAction
      label="Give up my seat"
      question="Give up your seat? The host is told and your meetup pass closes. You do not need a reason."
      yes="Yes, give it up"
      no="Keep my seat"
      onYes={async () => {
        const r = await postJson(`/api/tables/${tableId}/leave`);
        if (!r.ok) return r.error;
        void refreshNotices();
        if (onLeft) onLeft();
        else router.refresh();
        return null;
      }}
    />
  );
}

/** The host cancels. `onCancelled` runs instead of a refresh on pages that close with the meetup. */
export function CancelMeetup({ tableId, onCancelled }: { tableId: string; onCancelled?: () => void }) {
  const router = useRouter();
  return (
    <ConfirmAction
      label="Cancel meetup"
      question="Cancel this meetup? It leaves the board and everyone with a seat or a request is told."
      yes="Yes, cancel it"
      no="Keep it"
      onYes={async () => {
        const r = await postJson(`/api/tables/${tableId}`, undefined, 'DELETE');
        if (!r.ok) return r.error;
        void refreshNotices();
        if (onCancelled) onCancelled();
        else router.refresh();
        return null;
      }}
    />
  );
}

function MoveForm({ tableId, city, date: from, slot: fromSlot, onClose }: { tableId: string; city: CitySlug; date: string; slot: TimeSlot; onClose: () => void }) {
  const router = useRouter();
  const t = useT();
  const [now] = useState(() => new Date());
  const open = (d: string, s: TimeSlot) => isBookable(city, d, s, now) && !(d === from && s === fromSlot);
  const dates = bookableDates(city, now).filter((d) => TIME_SLOTS.some((s) => open(d, s.key)));
  const [date, setDate] = useState(dates.find((d) => d > from && open(d, fromSlot)) ?? dates[0] ?? '');
  const [slot, setSlot] = useState<TimeSlot>(open(date, fromSlot) ? fromSlot : (TIME_SLOTS.find((s) => open(date, s.key))?.key ?? fromSlot));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="motion-fade space-y-4 border-t border-hairline/50 pt-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const r = await postJson(`/api/tables/${tableId}/reschedule`, { date, slot });
        setBusy(false);
        if (!r.ok) return setError(r.error);
        onClose();
        router.refresh();
      }}
    >
      <label className="block max-w-[240px]">
        <span className="label"><T>New day</T></span>
        <span className="relative block">
          <select
            className="field field-select num"
            value={date}
            onChange={(e) => {
              const d = e.target.value;
              setDate(d);
              if (!open(d, slot)) setSlot(TIME_SLOTS.find((s) => open(d, s.key))?.key ?? slot);
            }}
          >
            {dates.map((d) => (
              <option key={d} value={d}>{t(fmtDate(d))}</option>
            ))}
          </select>
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted">
            <path d="M4 6.25L8 10.25L12 6.25" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </label>
      <fieldset>
        <legend className="label"><T>New time</T></legend>
        <div className="flex flex-wrap gap-2">
          {TIME_SLOTS.map((s) => (
            <button key={s.key} type="button" className="chip disabled:cursor-not-allowed disabled:opacity-40" aria-pressed={slot === s.key} disabled={!open(date, s.key)} onClick={() => setSlot(s.key)}>
              <T>{s.label}</T> <span className="num text-[11px] text-muted"><T>{slotTimes(s.key)}</T></span>
            </button>
          ))}
        </div>
      </fieldset>
      {error && <p className="motion-fade text-sm text-danger" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn-primary" disabled={busy || !date}><T>{busy ? 'Moving' : 'Move meetup'}</T></button>
        <button type="button" className="btn-quiet px-3 text-sm" disabled={busy} onClick={onClose}><T>Keep the time</T></button>
      </div>
    </form>
  );
}

/** The host moves an upcoming meetup from My board. */
export function MoveMeetup(p: { tableId: string; city: CitySlug; date: string; slot: TimeSlot }) {
  const [moving, setMoving] = useState(false);
  if (!moving) return <button type="button" className="btn-quiet text-sm" onClick={() => setMoving(true)}><T>Move to another time</T></button>;
  return (
    <div className="w-full">
      <MoveForm {...p} onClose={() => setMoving(false)} />
    </div>
  );
}

export interface DownToTwoProps {
  tableId: string;
  passId: string;
  role: 'host' | 'guest';
  /** First name of the other person who is still going. */
  other: string;
  city: CitySlug;
  date: string;
  slot: TimeSlot;
  /** The meetup title, on My board where several meetups can be listed. */
  title?: string;
  /** On a pass or meetup page, which close once you leave: go to My board after. */
  leavesPage?: boolean;
}

/** Shown to BOTH people who are still going once a group drops to two. It clears when someone joins or the host moves it. */
export function DownToTwo({ tableId, passId, role, other, city, date, slot, title, leavesPage }: DownToTwoProps) {
  const router = useRouter();
  const away = leavesPage ? () => router.push('/me') : undefined;
  const [moving, setMoving] = useState(false);
  const host = role === 'host';
  const t = useT();
  return (
    <section aria-label={t('Down to 2 people')} className="surface space-y-4 border border-hairline/50 p-5">
      <div className="space-y-1.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">{title ? <T vars={{ title }}>{'{title} is down to 2 people'}</T> : <T>This meetup is down to 2 people</T>}</h2>
        <p className="max-w-[62ch] text-sm leading-relaxed text-ink-soft">
          <T vars={{ other }}>
            {host
              ? 'A guest gave up a seat, so right now it is just you and {other}. If you are both happy to meet as two, there is nothing to do. If not, move it or cancel it.'
              : 'A guest gave up a seat, so right now it is just you and {other}, the host. If you are happy to meet as two, there is nothing to do. If not, ask to move it or give up your seat.'}
          </T>
        </p>
      </div>
      {moving ? (
        <MoveForm tableId={tableId} city={city} date={date} slot={slot} onClose={() => setMoving(false)} />
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {host ? (
            <button type="button" className="btn-secondary" onClick={() => setMoving(true)}><T>Move to another time</T></button>
          ) : (
            <button type="button" className="btn-secondary" onClick={() => openChat(passId)}><T vars={{ other }}>{'Ask {other} to move it'}</T></button>
          )}
          {host ? <CancelMeetup tableId={tableId} onCancelled={away} /> : <LeaveSeat tableId={tableId} onLeft={away} />}
        </div>
      )}
    </section>
  );
}
