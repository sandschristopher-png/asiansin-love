'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, MapPin, ShieldCheck, Video } from 'lucide-react';
import { FieldBubble, useFieldBubble } from '@/components/feedback/FieldBubble';
import { QrCode } from '@/components/QrCode';
import { VenueMapLinks } from '@/components/board/VenueMapLinks';
import { DownToTwo, LeaveSeat, type DownToTwoProps } from '@/components/board/SeatChanges';
import { ReportButton } from '@/components/safety/ReportButton';
import { EmergencyCard } from '@/components/safety/EmergencyHelp';
import { showBanner } from '@/lib/feedback/banner';
import { postJson } from '@/lib/client/api';
import { readPassNotices } from '@/lib/client/notices';
import { closeChat, openChat } from '@/lib/client/chat';
import { ChatButton } from '@/components/chat/ChatButton';
import type { PassPhase } from '@/lib/pass/thread';
import { TIME_SLOTS, getMarket } from '@/lib/markets';
import { PLACE_MAX, PLACE_PLACEHOLDER, PUBLIC_PLACE_CONFIRMATION } from '@/lib/board/place';
import { fmtDate } from '@/lib/board/format';

export interface PassPerson {
  user_id: string;
  name: string;
  role: 'host' | 'guest' | 'member';
  checked_in: boolean;
  no_show: boolean;
}

export interface PassViewProps {
  passId: string;
  me: string;
  kind: 'table' | 'intro';
  title: string;
  code: string;
  city?: string | null;
  /** The public place, free text written by the host (or set on an intro pass). */
  place: string | null;
  window: { day: string; times: string } | null;
  phase: PassPhase;
  noShowOpen: boolean;
  people: PassPerson[];
  /** Set for both people while a group is down to two. */
  downToTwo: DownToTwoProps | null;
  /** The meetup a guest may still give up a seat at. */
  leaveTableId: string | null;
  dates: string[];
  presetCode: string | null;
  videoCheck: boolean;
}

/** While check-in is open, how soon one person's screen shows that another has checked in. */
const ARRIVALS_MS = 3_000;

const SLOT_LABEL = Object.fromEntries(TIME_SLOTS.map((s) => [s.key, s.label]));

export function PassView(p: PassViewProps) {
  const others = p.people.filter((x) => x.user_id !== p.me);
  const meRow = p.people.find((x) => x.user_id === p.me);
  const iAmHost = meRow?.role === 'host';
  const market = p.city ? getMarket(p.city) : undefined;
  const arrived = p.people.filter((x) => x.checked_in).length;
  const allIn = arrived === p.people.length;
  useArrivals(p.passId, arrived, p.phase === 'live' && !allIn);
  useOpened(p.passId);
  const router = useRouter();
  const t = useT();

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        {p.downToTwo && <DownToTwo {...p.downToTwo} leavesPage />}
        <article className="card overflow-hidden">
          <div className="space-y-3 p-5 md:p-6">
            <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] md:text-[32px]">{p.kind === 'intro' ? t(p.title) : p.title}</h1>
            {p.place ? (
              <div className="flex items-start gap-2">
                <MapPin aria-hidden className="mt-1 h-4 w-4 flex-none text-accent" />
                <VenueMapLinks place={p.place} city={p.city} />
              </div>
            ) : (
              <p className="text-sm text-ink-soft"><T>No place yet. Pick a public place and a time below.</T></p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
              <ChatButton passId={p.passId} label={p.kind === 'table' ? undefined : 'Notes'} />
              {p.leaveTableId && !p.downToTwo && <LeaveSeat tableId={p.leaveTableId} onLeft={() => { closeChat(); router.push('/me'); }} />}
            </div>
          </div>
          <div className="perforation" aria-hidden />
          <dl className="grid grid-cols-3 gap-3 px-5 py-4 md:px-6">
            <div>
              <dt className="text-[13px] font-medium text-muted"><T>Date</T></dt>
              <dd className="num text-[15px] font-semibold"><T>{p.window?.day ?? 'Not set'}</T></dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-muted"><T>Window</T></dt>
              <dd className="num text-[15px] font-semibold"><T>{p.window?.times ?? 'Not set'}</T></dd>
            </div>
            <div className="text-right">
              <dt className="text-[13px] font-medium text-muted"><T>Code</T></dt>
              <dd className="code text-[15px] font-semibold text-accent-strong">{p.code}</dd>
            </div>
          </dl>
          <div className="border-t border-hairline/50 px-5 py-3 text-xs leading-relaxed text-ink-soft md:px-6">
            <T>{p.phase === 'closed'
              ? 'This meetup is closed, so nobody is expected to be there.'
              : 'Phone numbers, emails, handles and links are masked in the chat. Keep meetup details here until you meet.'}</T>
          </div>
        </article>

        {p.kind === 'intro' && p.phase !== 'closed' && !p.people.some((x) => x.checked_in) && <PlanSetter passId={p.passId} dates={p.dates} />}

        <section className="card p-5">
          <h2 className="text-lg font-semibold"><T>At this meetup</T></h2>
          <ul className="mt-3 divide-y divide-hairline">
            {p.people.map((x) => (
              <li key={x.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="text-sm">
                  <span className="font-semibold text-ink">{x.user_id === p.me ? t('You') : x.name}</span>{' '}
                  <span className="text-muted"><T>{x.role === 'host' ? 'Host' : x.role === 'guest' ? 'Guest' : 'Member'}</T></span>
                </span>
                <span className="flex items-center gap-3">
                  {x.checked_in ? (
                    <span className="motion-fade flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <CheckCircle2 aria-hidden className="h-4 w-4 text-accent" /> <T>Checked in</T>
                    </span>
                  ) : x.no_show ? (
                    <span className="text-xs text-muted"><T>Marked no-show</T></span>
                  ) : (
                    <span className="text-xs text-muted"><T>Not checked in</T></span>
                  )}
                  {iAmHost && x.role === 'guest' && !x.checked_in && !x.no_show && p.noShowOpen && <NoShowButton passId={p.passId} target={x.user_id} />}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <aside className="space-y-6">
        {p.phase !== 'closed' && <CheckIn passId={p.passId} phase={p.phase} presetCode={p.presetCode} checkedIn={Boolean(meRow?.checked_in)} checkedInText={checkedInText(p.people.length, allIn, p.phase === 'live')} />}
        {p.videoCheck && p.phase !== 'closed' && (
          <section className="surface space-y-2 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Video aria-hidden className="h-4 w-4 text-accent" /> <T>60s video check</T>
            </h2>
            <p className="text-xs text-ink-soft"><T>A short in-app video hello before meeting. Not available yet in your city.</T></p>
            <button type="button" className="btn-secondary" disabled><T>Request 60s video check</T></button>
          </section>
        )}
        <section className="surface space-y-2 p-5 text-sm leading-relaxed text-ink-soft">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <ShieldCheck aria-hidden className="h-4 w-4 text-accent" /> <T>Meet clean</T>
          </p>
          <p><T>Stay at the public place on this pass. Never send money, load or crypto. Leave any time; you owe nobody your time.</T></p>
          <Link href="/safety" className="link-quiet"><T>Safety guide</T></Link>
        </section>
        {market && <EmergencyCard city={market.name} country={market.country} />}
        {others.map((o) => (
          <ReportButton key={o.user_id} kind="member" target={o.user_id} memberLabel={o.name} />
        ))}
      </aside>
    </div>
  );
}

/** Opening the pass clears the notices that lead here. A link that ends in #notes (a push, a notice) opens the chat too. */
function useOpened(passId: string) {
  useEffect(() => {
    const read = () => document.visibilityState === 'visible' && void readPassNotices('pass', passId);
    const chat = () => {
      if (window.location.hash !== '#notes') return;
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      openChat(passId);
    };
    read();
    chat();
    document.addEventListener('visibilitychange', read);
    window.addEventListener('hashchange', chat);
    return () => {
      document.removeEventListener('visibilitychange', read);
      window.removeEventListener('hashchange', chat);
    };
  }, [passId]);
}

/** Checking in on one phone shows on everyone else's. Asks only while the pass is on screen and somebody is still missing. */
function useArrivals(passId: string, arrived: number, waiting: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!waiting) return;
    let stopped = false;
    const look = async () => {
      if (document.visibilityState !== 'visible') return;
      const r = await fetch(`/api/pass/${passId}/checkin`, { cache: 'no-store', signal: AbortSignal.timeout(ARRIVALS_MS) })
        .then((res) => (res.ok ? (res.json() as Promise<{ arrived?: number }>) : null))
        .catch(() => null);
      if (!stopped && typeof r?.arrived === 'number' && r.arrived !== arrived) router.refresh();
    };
    const id = window.setInterval(look, ARRIVALS_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [passId, arrived, waiting, router]);
}

async function fetchMyCode(passId: string): Promise<{ code: string; expiresAt: number; origin: string } | 'off' | null> {
  try {
    const res = await fetch(`/api/pass/${passId}/code`, { cache: 'no-store' });
    if (res.status === 503) return 'off';
    if (!res.ok) return null;
    const d = (await res.json()) as { code: string; expires_in_ms: number };
    return { code: d.code, expiresAt: Date.now() + d.expires_in_ms, origin: window.location.origin };
  } catch {
    return null;
  }
}

function checkedInText(people: number, allIn: boolean, live: boolean): string {
  if (allIn) return people === 2 ? "You're both checked in." : 'Everyone is checked in.';
  return live ? 'You are checked in. Show your code if another guest arrives.' : 'You are checked in.';
}

function CheckIn({ passId, phase, presetCode, checkedIn, checkedInText }: { passId: string; phase: PassViewProps['phase']; presetCode: string | null; checkedIn: boolean; checkedInText: string }) {
  const router = useRouter();
  const t = useT();
  const [mine, setMine] = useState<{ code: string; expiresAt: number; origin: string } | null>(null);
  /** The server cannot sign codes: say so instead of showing nothing. */
  const [off, setOff] = useState(false);
  const [left, setLeft] = useState(0);
  const [entry, setEntry] = useState(presetCode ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // `round` bumps when the shown code expires, which fetches the next one.
  const [round, setRound] = useState(0);
  useEffect(() => {
    let cancelled = false;
    fetchMyCode(passId).then((m) => {
      if (cancelled || !m) return;
      if (m === 'off') setOff(true);
      else setMine(m);
    });
    return () => {
      cancelled = true;
    };
  }, [passId, round]);

  useEffect(() => {
    if (!mine) return;
    const id = setInterval(() => {
      const ms = mine.expiresAt - Date.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms <= 0) {
        clearInterval(id);
        setRound((r) => r + 1);
      }
    }, 500);
    return () => clearInterval(id);
  }, [mine]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await postJson<{ credited: boolean; met_irl_count: number }>(`/api/pass/${passId}/checkin`, { code: entry });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setMsg({
      ok: true,
      text: t(r.data.credited ? `Met IRL confirmed. You are at ${r.data.met_irl_count}.` : 'Checked in. Met IRL counts once per pair per week.'),
    });
    router.refresh();
  };

  return (
    <section className="card space-y-4 p-5">
      <h2 className="text-lg font-semibold"><T>Check in together</T></h2>
      {phase === 'no_plan' && <p className="motion-fade text-sm text-ink-soft"><T>Set a place and time first. Check-in opens in that window.</T></p>}
      {phase === 'before' && <p className="motion-fade text-sm text-ink-soft"><T>Check-in opens when the time window starts. Your code is ready below.</T></p>}
      {phase === 'after' && <p className="motion-fade text-sm text-ink-soft"><T>The window has ended. Check-in is closed.</T></p>}
      {off && <p className="motion-fade text-sm text-danger" role="alert"><T>Check-in codes are not working right now. Your seat and the chat are not affected.</T></p>}
      {mine && (
        <div className="motion-rise flex items-center gap-4">
          <QrCode value={`${mine.origin}/pass/${passId}?code=${mine.code}`} size={112} label={t('Your check-in QR code')} />
          <div>
            <p className="text-xs text-muted"><T>Your code</T></p>
            <p key={mine.code} className="motion-fade code text-[28px] font-semibold tracking-[0.12em] text-ink" aria-live="polite">
              {mine.code}
            </p>
            <p className="num text-xs text-muted"><T vars={{ n: left }}>{'Changes in {n}s'}</T></p>
          </div>
        </div>
      )}
      {phase === 'live' && !checkedIn && (
        <form onSubmit={submit} className="motion-rise space-y-2">
          <label className="block">
            <span className="label"><T>Their code</T></span>
            <input className="field code uppercase tracking-[0.14em]" value={entry} onChange={(e) => setEntry(e.target.value)} maxLength={8} autoComplete="off" placeholder="ABC234" />
          </label>
          <button type="submit" className="btn-primary w-full justify-center" disabled={busy || entry.trim().length < 6}>
            <T>{busy ? 'Checking' : 'Confirm we met'}</T>
          </button>
          <p className="hint"><T>Enter or scan the other person&apos;s code while you are together. No location is asked for.</T></p>
        </form>
      )}
      {checkedIn && <p className="motion-rise text-sm text-ink"><T>{checkedInText}</T></p>}
      {msg && (
        <p className={`motion-fade text-sm ${msg.ok ? 'text-accent-strong' : 'text-danger'}`} role={msg.ok ? 'status' : 'alert'}>
          {msg.text}
        </p>
      )}
    </section>
  );
}

function NoShowButton({ passId, target }: { passId: string; target: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <span>
      <button
        type="button"
        className="btn-quiet text-xs"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const r = await postJson(`/api/pass/${passId}/no-show`, { target });
          setBusy(false);
          if (!r.ok) return setErr(r.error);
          router.refresh();
        }}
      >
        <T>Mark no-show</T>
      </button>
      {err && <span className="block text-xs text-danger">{err}</span>}
    </span>
  );
}

function PlanSetter({ passId, dates }: { passId: string; dates: string[] }) {
  const router = useRouter();
  const t = useT();
  const [place, setPlace] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [date, setDate] = useState(dates[0] ?? '');
  const [slot, setSlot] = useState('afternoon');
  const { nudge, show, clear } = useFieldBubble<'place' | 'confirmed' | 'date'>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <section className="card space-y-4 p-5">
      <h2 className="text-lg font-semibold"><T>Pick a public place and time</T></h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <FieldBubble field="place" nudge={nudge} className="sm:col-span-3">
          <label className="block sm:col-span-3">
            <span className="label"><T>Public place or neighborhood</T></span>
            <input className="field" value={place} maxLength={PLACE_MAX} onChange={(e) => { setPlace(e.target.value); clear('place'); }} placeholder={t(PLACE_PLACEHOLDER)} autoComplete="off" />
          </label>
        </FieldBubble>
        <FieldBubble field="confirmed" nudge={nudge} className="sm:col-span-3">
          <label className="flex items-start gap-3 rounded-[8px] border border-control bg-white p-3 text-sm leading-relaxed text-ink sm:col-span-3">
            <input type="checkbox" className="check mt-0.5" checked={confirmed} onChange={(e) => { setConfirmed(e.target.checked); clear('confirmed'); }} />
            <span><T>{PUBLIC_PLACE_CONFIRMATION}</T></span>
          </label>
        </FieldBubble>
        <FieldBubble field="date" nudge={nudge}>
          <label className="block">
            <span className="label"><T>Day</T></span>
            <select className="field num" value={date} onChange={(e) => setDate(e.target.value)}>
              {dates.map((d) => (
                <option key={d} value={d}>{t(fmtDate(d))}</option>
              ))}
            </select>
          </label>
        </FieldBubble>
        <label className="block sm:col-span-2">
          <span className="label"><T>Slot</T></span>
          <select className="field" value={slot} onChange={(e) => setSlot(e.target.value)}>
            {Object.entries(SLOT_LABEL).map(([k, v]) => (
              <option key={k} value={k}>{t(v)}</option>
            ))}
          </select>
        </label>
      </div>
      {err && <p className="motion-fade text-sm text-danger" role="alert">{err}</p>}
      <button
        type="button"
        className="btn-primary"
        disabled={busy}
        onClick={async () => {
          if (place.trim().length < 3) return show('place', t('Name a public place or neighborhood'));
          if (!confirmed) return show('confirmed', t('Please confirm the place is public first'));
          setBusy(true);
          setErr(null);
          const r = await postJson(`/api/pass/${passId}/plan`, { place, public_place_confirmed: confirmed, date, slot });
          setBusy(false);
          if (!r.ok) return r.field === 'place' || r.field === 'confirmed' || r.field === 'date' ? show(r.field, r.error) : setErr(r.error);
          showBanner({ title: t('Meetup set') });
          router.refresh();
        }}
      >
        <T>{busy ? 'Saving' : 'Set meetup'}</T>
      </button>
    </section>
  );
}
