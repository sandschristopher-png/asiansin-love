'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, m } from 'framer-motion';
import { CheckCircle2, MapPin, ShieldCheck, Video } from 'lucide-react';
import { FieldBubble, useFieldBubble } from '@/components/feedback/FieldBubble';
import { QrCode } from '@/components/QrCode';
import { EASE } from '@/components/motion/MotionProvider';
import { VenueMapLinks } from '@/components/board/VenueMapLinks';
import { DownToTwo, LeaveSeat, type DownToTwoProps } from '@/components/board/SeatChanges';
import { ReportButton } from '@/components/safety/ReportButton';
import { EmergencyCard } from '@/components/safety/EmergencyHelp';
import { showBanner } from '@/lib/feedback/banner';
import { postJson } from '@/lib/client/api';
import { LIMITS, TIME_SLOTS, getMarket } from '@/lib/markets';
import { PLACE_MAX, PLACE_PLACEHOLDER, PUBLIC_PLACE_CONFIRMATION } from '@/lib/board/place';
import { fmtDate } from '@/lib/board/format';

export interface PassPerson {
  user_id: string;
  name: string;
  role: 'host' | 'guest' | 'member';
  checked_in: boolean;
  no_show: boolean;
}

export interface PassNote {
  id: string;
  sender_id: string;
  name: string;
  body: string;
  /** Local time in the meetup's city, formatted on the server. */
  time: string;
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
  phase: 'no_plan' | 'before' | 'live' | 'after' | 'closed';
  noShowOpen: boolean;
  people: PassPerson[];
  /** Set for both people while a group is down to two. */
  downToTwo: DownToTwoProps | null;
  /** The meetup a guest may still give up a seat at. */
  leaveTableId: string | null;
  notes: PassNote[];
  dates: string[];
  presetCode: string | null;
  videoCheck: boolean;
}

const SLOT_LABEL = Object.fromEntries(TIME_SLOTS.map((s) => [s.key, s.label]));

export function PassView(p: PassViewProps) {
  const router = useRouter();
  const others = p.people.filter((x) => x.user_id !== p.me);
  const meRow = p.people.find((x) => x.user_id === p.me);
  const iAmHost = meRow?.role === 'host';
  const market = p.city ? getMarket(p.city) : undefined;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        {p.downToTwo && <DownToTwo {...p.downToTwo} leavesPage />}
        <article className="card overflow-hidden">
          <div className="space-y-3 p-5 md:p-6">
            <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] md:text-[32px]">{p.title}</h1>
            {p.place ? (
              <div className="flex items-start gap-2">
                <MapPin aria-hidden className="mt-1 h-4 w-4 flex-none text-accent" />
                <VenueMapLinks place={p.place} city={p.city} />
              </div>
            ) : (
              <p className="text-sm text-ink-soft">No place yet. Pick a public place and a time below.</p>
            )}
          </div>
          <div className="perforation" aria-hidden />
          <dl className="grid grid-cols-3 gap-3 px-5 py-4 md:px-6">
            <div>
              <dt className="text-[13px] font-medium text-muted">Date</dt>
              <dd className="num text-[15px] font-semibold">{p.window?.day ?? 'Not set'}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-muted">Window</dt>
              <dd className="num text-[15px] font-semibold">{p.window?.times ?? 'Not set'}</dd>
            </div>
            <div className="text-right">
              <dt className="text-[13px] font-medium text-muted">Code</dt>
              <dd className="code text-[15px] font-semibold text-accent-strong">{p.code}</dd>
            </div>
          </dl>
          <div className="border-t border-hairline/50 px-5 py-3 text-xs leading-relaxed text-ink-soft md:px-6">
            {p.phase === 'closed'
              ? 'This meetup is closed, so nobody is expected to be there.'
              : 'Phone numbers, emails, handles and links are masked in notes. Keep meetup details here until you meet.'}
          </div>
        </article>

        {p.kind === 'intro' && p.phase !== 'closed' && !p.people.some((x) => x.checked_in) && <PlanSetter passId={p.passId} dates={p.dates} />}

        <section className="card p-5">
          <h2 className="text-lg font-semibold">At this meetup</h2>
          <ul className="mt-3 divide-y divide-hairline">
            {p.people.map((x) => (
              <li key={x.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="text-sm">
                  <span className="font-semibold text-ink">{x.user_id === p.me ? 'You' : x.name}</span>{' '}
                  <span className="text-muted">{x.role === 'host' ? 'Host' : x.role === 'guest' ? 'Guest' : 'Member'}</span>
                </span>
                <span className="flex items-center gap-3">
                  {x.checked_in ? (
                    <span className="motion-fade flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <CheckCircle2 aria-hidden className="h-4 w-4 text-accent" /> Checked in
                    </span>
                  ) : x.no_show ? (
                    <span className="text-xs text-muted">Marked no-show</span>
                  ) : (
                    <span className="text-xs text-muted">Not checked in</span>
                  )}
                  {iAmHost && x.role === 'guest' && !x.checked_in && !x.no_show && p.noShowOpen && <NoShowButton passId={p.passId} target={x.user_id} />}
                </span>
              </li>
            ))}
          </ul>
          {p.leaveTableId && !p.downToTwo && (
            <div className="border-t border-hairline/50 pt-3">
              <LeaveSeat tableId={p.leaveTableId} onLeft={() => router.push('/me')} />
            </div>
          )}
        </section>

        <Notes passId={p.passId} me={p.me} notes={p.notes} closed={p.phase === 'closed'} />
      </div>

      <aside className="space-y-6">
        {p.phase !== 'closed' && <CheckIn passId={p.passId} phase={p.phase} presetCode={p.presetCode} checkedIn={Boolean(meRow?.checked_in)} />}
        {p.videoCheck && p.phase !== 'closed' && (
          <section className="surface space-y-2 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Video aria-hidden className="h-4 w-4 text-accent" /> 60s video check
            </h2>
            <p className="text-xs text-ink-soft">A short in-app video hello before meeting. Not available yet in your city.</p>
            <button type="button" className="btn-secondary" disabled>Request 60s video check</button>
          </section>
        )}
        <section className="surface space-y-2 p-5 text-sm leading-relaxed text-ink-soft">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <ShieldCheck aria-hidden className="h-4 w-4 text-accent" /> Meet clean
          </p>
          <p>Stay at the public place on this pass. Never send money, load or crypto. Leave any time; you owe nobody your time.</p>
          <Link href="/safety" className="link-quiet">Safety guide</Link>
        </section>
        {market && <EmergencyCard city={market.name} country={market.country} />}
        {others.map((o) => (
          <ReportButton key={o.user_id} kind="member" target={o.user_id} memberLabel={o.name} buttonLabel={`Report ${o.name}`} />
        ))}
      </aside>
    </div>
  );
}

async function fetchMyCode(passId: string): Promise<{ code: string; expiresAt: number; origin: string } | null> {
  try {
    const res = await fetch(`/api/pass/${passId}/code`, { cache: 'no-store' });
    if (!res.ok) return null;
    const d = (await res.json()) as { code: string; expires_in_ms: number };
    return { code: d.code, expiresAt: Date.now() + d.expires_in_ms, origin: window.location.origin };
  } catch {
    return null;
  }
}

function CheckIn({ passId, phase, presetCode, checkedIn }: { passId: string; phase: PassViewProps['phase']; presetCode: string | null; checkedIn: boolean }) {
  const router = useRouter();
  const [mine, setMine] = useState<{ code: string; expiresAt: number; origin: string } | null>(null);
  const [left, setLeft] = useState(0);
  const [entry, setEntry] = useState(presetCode ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // `round` bumps when the shown code expires, which fetches the next one.
  const [round, setRound] = useState(0);
  useEffect(() => {
    let cancelled = false;
    fetchMyCode(passId).then((m) => {
      if (!cancelled && m) setMine(m);
    });
    return () => {
      cancelled = true;
    };
  }, [passId, round]);

  useEffect(() => {
    if (!mine) return;
    const t = setInterval(() => {
      const ms = mine.expiresAt - Date.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms <= 0) {
        clearInterval(t);
        setRound((r) => r + 1);
      }
    }, 500);
    return () => clearInterval(t);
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
      text: r.data.credited ? `Met IRL confirmed. You are at ${r.data.met_irl_count}.` : 'Checked in. Met IRL counts once per pair per week.',
    });
    router.refresh();
  };

  return (
    <section className="card space-y-4 p-5">
      <h2 className="text-lg font-semibold">Check in together</h2>
      {phase === 'no_plan' && <p className="motion-fade text-sm text-ink-soft">Set a place and time first. Check-in opens in that window.</p>}
      {phase === 'before' && <p className="motion-fade text-sm text-ink-soft">Check-in opens when the time window starts. Your code is ready below.</p>}
      {phase === 'after' && <p className="motion-fade text-sm text-ink-soft">The window has ended. Check-in is closed.</p>}
      {mine && (
        <div className="motion-rise flex items-center gap-4">
          <QrCode value={`${mine.origin}/pass/${passId}?code=${mine.code}`} size={112} label="Your check-in QR code" />
          <div>
            <p className="text-xs text-muted">Your code</p>
            <p key={mine.code} className="motion-fade code text-[28px] font-semibold tracking-[0.12em] text-ink" aria-live="polite">
              {mine.code}
            </p>
            <p className="num text-xs text-muted">Changes in {left}s</p>
          </div>
        </div>
      )}
      {phase === 'live' && !checkedIn && (
        <form onSubmit={submit} className="motion-rise space-y-2">
          <label className="block">
            <span className="label">Their code</span>
            <input className="field code uppercase tracking-[0.14em]" value={entry} onChange={(e) => setEntry(e.target.value)} maxLength={8} autoComplete="off" placeholder="ABC234" />
          </label>
          <button type="submit" className="btn-primary w-full justify-center" disabled={busy || entry.trim().length < 6}>
            {busy ? 'Checking' : 'Confirm we met'}
          </button>
          <p className="hint">Enter or scan the other person&apos;s code while you are together. No location is asked for.</p>
        </form>
      )}
      {checkedIn && <p className="motion-rise text-sm text-ink">You are checked in. Show your code so others can check in too.</p>}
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
        Mark no-show
      </button>
      {err && <span className="block text-xs text-danger">{err}</span>}
    </span>
  );
}

function PlanSetter({ passId, dates }: { passId: string; dates: string[] }) {
  const router = useRouter();
  const [place, setPlace] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [date, setDate] = useState(dates[0] ?? '');
  const [slot, setSlot] = useState('afternoon');
  const { nudge, show, clear } = useFieldBubble<'place' | 'confirmed' | 'date'>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <section className="card space-y-4 p-5">
      <h2 className="text-lg font-semibold">Pick a public place and time</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <FieldBubble field="place" nudge={nudge} className="sm:col-span-3">
          <label className="block sm:col-span-3">
            <span className="label">Public place or neighborhood</span>
            <input className="field" value={place} maxLength={PLACE_MAX} onChange={(e) => { setPlace(e.target.value); clear('place'); }} placeholder={PLACE_PLACEHOLDER} autoComplete="off" />
          </label>
        </FieldBubble>
        <FieldBubble field="confirmed" nudge={nudge} className="sm:col-span-3">
          <label className="flex items-start gap-3 rounded-[8px] border border-control bg-white p-3 text-sm leading-relaxed text-ink sm:col-span-3">
            <input type="checkbox" className="check mt-0.5" checked={confirmed} onChange={(e) => { setConfirmed(e.target.checked); clear('confirmed'); }} />
            <span>{PUBLIC_PLACE_CONFIRMATION}</span>
          </label>
        </FieldBubble>
        <FieldBubble field="date" nudge={nudge}>
          <label className="block">
            <span className="label">Day</span>
            <select className="field num" value={date} onChange={(e) => setDate(e.target.value)}>
              {dates.map((d) => (
                <option key={d} value={d}>{fmtDate(d)}</option>
              ))}
            </select>
          </label>
        </FieldBubble>
        <label className="block sm:col-span-2">
          <span className="label">Slot</span>
          <select className="field" value={slot} onChange={(e) => setSlot(e.target.value)}>
            {Object.entries(SLOT_LABEL).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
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
          if (place.trim().length < 3) return show('place', 'Name a public place or neighborhood');
          if (!confirmed) return show('confirmed', 'Please confirm the place is public first');
          setBusy(true);
          setErr(null);
          const r = await postJson(`/api/pass/${passId}/plan`, { place, public_place_confirmed: confirmed, date, slot });
          setBusy(false);
          if (!r.ok) return r.field === 'place' || r.field === 'confirmed' || r.field === 'date' ? show(r.field, r.error) : setErr(r.error);
          showBanner({ title: 'Meetup set' });
          router.refresh();
        }}
      >
        {busy ? 'Saving' : 'Set meetup'}
      </button>
    </section>
  );
}

function Notes({ passId, me, notes, closed }: { passId: string; me: string; notes: PassNote[]; closed: boolean }) {
  const router = useRouter();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const { nudge, show, clear } = useFieldBubble<'note'>();
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    clear();
    const r = await postJson<{ masked: boolean }>(`/api/pass/${passId}/notes`, { body });
    setBusy(false);
    if (!r.ok) return show('note', r.error);
    setBody('');
    if (r.data.masked) show('note', 'Contact details were masked');
    router.refresh();
  };
  return (
    <section id="notes" className="card scroll-mt-24 p-5">
      <h2 className="text-lg font-semibold">Notes</h2>
      <p className="mt-1 text-xs text-muted">For logistics only: running late, which table, what you are wearing.</p>
      <ul className="mt-4 space-y-3">
        {notes.length === 0 && <li className="text-sm text-ink-soft">No notes yet.</li>}
        {/* Notes already here stay put; one that arrives or is sent fades in and glides up. */}
        <AnimatePresence initial={false}>
          {notes.map((n) => (
            <m.li key={n.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: EASE }} className={`rounded-[8px] border p-3 ${n.sender_id === me ? 'border-accent bg-accent-tint' : 'border-hairline bg-white'}`}>
              <p className="flex items-center justify-between gap-2 text-xs text-muted">
                <span className="font-semibold text-ink">{n.sender_id === me ? 'You' : n.name}</span>
                <span className="num">{n.time}</span>
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink">{n.body}</p>
              {n.sender_id !== me && (
                <div className="mt-1">
                  <ReportButton kind="pass_note" target={n.id} memberLabel={n.name} buttonLabel={`Report ${n.name}'s note`} compact />
                </div>
              )}
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
      {!closed && (
        <form onSubmit={send} className="mt-4 space-y-2">
          <FieldBubble field="note" nudge={nudge}>
            <label className="block">
              <span className="sr-only">Write a note</span>
              <textarea className="field min-h-[72px]" value={body} maxLength={LIMITS.passNote} onChange={(e) => { setBody(e.target.value); clear('note'); }} placeholder="I am at the window table, blue cap." />
            </label>
          </FieldBubble>
          <div className="flex items-center justify-between gap-2">
            <span className="hint num">{body.length}/{LIMITS.passNote}</span>
            <button type="submit" className="btn-secondary" disabled={busy || !body.trim()}>{busy ? 'Sending' : 'Send note'}</button>
          </div>
        </form>
      )}
    </section>
  );
}
