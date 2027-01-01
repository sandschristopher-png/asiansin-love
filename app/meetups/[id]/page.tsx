import { T } from '@/components/i18n/T';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublicTable } from '@/lib/board/data';
import { isToday } from '@/lib/board/expiry';
import { pageMeta } from '@/lib/seo/pageMeta';
import { EmergencyCard, SafetyLink } from '@/components/safety/EmergencyHelp';
import { fmtDate, seatsLine, seatsOpen, slotTimes } from '@/lib/board/format';
import { cityName, label, getMarket } from '@/lib/markets';
import { currentUser, serviceDb } from '@/lib/server/clients';
import { boardName } from '@/lib/board/notify';
import { ReportButton } from '@/components/safety/ReportButton';
import { VenueMapLinks } from '@/components/board/VenueMapLinks';
import { ShareMeetupPanel } from '@/components/board/ShareBoardButton';
import { DownToTwo, type DownToTwoProps } from '@/components/board/SeatChanges';
import { isDownToTwo } from '@/lib/board/expiry';
import type { BoardTable } from '@/lib/board/types';
import { loadPass } from '@/lib/pass/server';
import { SeatButton, type SeatState } from './SeatButton';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string }> };


export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const t = await getPublicTable(id);
  if (!t) return { title: 'Meetup not found', robots: { index: false } };
  const cName = cityName(t.city);
  const title = `${t.title} | ${t.code}`;
  const description = `${label.chip(t.intent_tag)} at ${t.place}, ${cName}. ${fmtDate(t.event_date)}, ${slotTimes(t.time_slot)}.`;
  return pageMeta({ title, description, path: `/meetups/${t.id}`, city: t.city, robots: { index: false, follow: true } });
}

type Viewer = { state: SeatState; passId: string | null; waitlistOpen: number };

/** How many more people the waitlist of a full meetup can take. */
async function waitlistOpen(tableId: string): Promise<number> {
  const db = serviceDb();
  if (!db) return 0;
  const [{ data: t }, { count }] = await Promise.all([
    db.from('hangout_tables').select('waitlist_slots').eq('id', tableId).maybeSingle(),
    db.from('seat_requests').select('id', { count: 'exact', head: true }).eq('table_id', tableId).eq('status', 'waitlisted'),
  ]);
  return Math.max(0, ((t?.waitlist_slots as number | undefined) ?? 0) - (count ?? 0));
}

/** The "down to 2" notice for either person still going, or null. */
async function downToTwo(t: BoardTable, passId: string | null, userId: string): Promise<DownToTwoProps | null> {
  const db = serviceDb();
  if (!db || !passId) return null;
  const pass = await loadPass(db, passId, userId);
  const me = pass?.participants.find((p) => p.user_id === userId);
  const other = pass?.participants.find((p) => p.user_id !== userId);
  if (!pass?.table || !me || me.role === 'member' || !other) return null;
  if (!isDownToTwo({ ...pass.table, starts_at: pass.starts_at, ends_at: pass.ends_at }, pass.participants.length, pass.participants.some((p) => p.checked_in_at), new Date())) return null;
  return { tableId: t.id, passId, role: me.role, other: await boardName(db, other.user_id), city: t.city, date: t.event_date, slot: t.time_slot };
}

async function viewerState(tableId: string, userId: string | null, full: boolean): Promise<Viewer> {
  const spots = full ? await waitlistOpen(tableId) : 0;
  if (!userId) return { state: 'anon', passId: null, waitlistOpen: spots };
  const db = serviceDb();
  if (!db) return { state: full ? 'full' : 'none', passId: null, waitlistOpen: spots };
  const [{ data: t }, { data: req }, { data: pass }] = await Promise.all([
    db.from('hangout_tables').select('host_id').eq('id', tableId).maybeSingle(),
    db.from('seat_requests').select('status').eq('table_id', tableId).eq('requester_id', userId).maybeSingle(),
    db.from('table_passes').select('id').eq('table_id', tableId).maybeSingle(),
  ]);
  const id = (pass?.id as string | undefined) ?? null;
  if (t?.host_id === userId) return { state: 'host', passId: id, waitlistOpen: spots };
  const s = req?.status as string | undefined;
  if (s === 'approved') return { state: 'approved', passId: id, waitlistOpen: spots };
  if (s === 'pending' || s === 'declined' || s === 'waitlisted') return { state: s, passId: null, waitlistOpen: spots };
  return { state: full ? 'full' : 'none', passId: null, waitlistOpen: spots };
}

export default async function MeetupPage({ params, searchParams }: Props) {
  const [{ id }, { posted }] = await Promise.all([params, searchParams]);
  const [t, user] = await Promise.all([getPublicTable(id), currentUser()]);
  if (!t) notFound();
  const now = new Date();
  const full = seatsOpen(t) === 0;
  const { state, passId, waitlistOpen: spots } = await viewerState(t.id, user?.id ?? null, full);
  const two = user && (state === 'host' || state === 'approved') ? await downToTwo(t, passId, user.id) : null;
  const today = isToday(t, t.city, now);
  const cName = cityName(t.city);
  const country = getMarket(t.city)?.country;
  const initial = (t.host_first_name.trim().slice(0, 1) || 'M').toUpperCase();

  return (
    <div className="mx-auto max-w-[1160px] px-5 sm:px-8 py-12 md:py-16">
      <nav className="mb-5 text-sm text-muted" aria-label="Breadcrumb">
        <Link href={`/cities/${t.city}`} className="link-quiet"><T tr={{ city: cName }}>{'{city} board'}</T></Link>
        <span aria-hidden> / </span>
        <span className="code">{t.code}</span>
      </nav>

      {posted === '1' && state === 'host' && (
        <div className="post-confirm mb-6 flex items-center gap-3.5 p-4" role="status">
          <span className="post-confirm-badge" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
              <path d="M4.5 10.5L8.2 14.2L15.5 6.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div className="post-confirm-copy text-sm">
            {t.is_private ? (
              <>
                <p className="font-semibold text-ink"><T>Your private meetup is ready.</T></p>
                <p className="text-ink-soft"><T>It is hidden from the public board. Share the link below with the people you want to invite.</T></p>
              </>
            ) : (
              <>
                <p className="font-semibold text-ink"><T tr={{ city: cName }}>{'Your meetup is live on the {city} board.'}</T></p>
                <p className="text-ink-soft"><T>Share it below or check My board when seat requests come in.</T></p>
              </>
            )}
          </div>
        </div>
      )}

      {two && (
        <div className="mb-6">
          <DownToTwo {...two} leavesPage />
        </div>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <article className="card overflow-hidden">
          <div className="space-y-4 p-5 md:p-7">
            <div className="meta flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
              <span><T>{label.chip(t.intent_tag)}</T></span>
              <span aria-hidden>·</span>
              <span><T>{label.group(t.group_size)}</T></span>
              {t.ladies_only && (
                <>
                  <span aria-hidden>·</span>
                  <span className="font-semibold text-ink"><T>Ladies only</T></span>
                </>
              )}
              {t.is_private && (
                <>
                  <span aria-hidden>·</span>
                  <span className="font-semibold text-ink"><T>Private invite</T></span>
                </>
              )}
              {today && (
                <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <span className="live-dot" aria-hidden />
                  <T>Today</T>
                </span>
              )}
            </div>
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] md:text-[36px]">{t.title}</h1>
            <VenueMapLinks place={t.place} city={t.city} showCity />
            <div className="flex items-center gap-3 pt-1">
              {t.host_photo ? (
                <div className="relative flex-none overflow-hidden rounded-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={t.host_photo}
                    alt=""
                    className="host-avatar"
                    decoding="async"
                    draggable={false}
                    data-protect-photo
                  />
                  <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />
                </div>
              ) : (
                <span aria-hidden="true" className="host-avatar-fallback">
                  {initial}
                </span>
              )}
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
                <span>
                  <T vars={{ name: t.host_first_name }} slots={{ b: { className: 'font-semibold text-ink' } }}>{'Hosted by <b>{name}</b>'}</T>
                </span>
                <span className="num flex items-center gap-1.5 text-ink">
                  <span className="live-dot" aria-hidden />
                  <T>{`Met IRL: ${t.host_met_irl}`}</T>
                </span>
              </p>
            </div>
          </div>
          <div className="perforation" aria-hidden />
          <dl className="grid grid-cols-3 gap-3 px-5 py-4 md:px-7">
            <div>
              <dt className="text-[13px] font-medium text-muted"><T>Date</T></dt>
              <dd className="num text-[15px] font-semibold"><T>{fmtDate(t.event_date)}</T></dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-muted"><T>{label.slot(t.time_slot)}</T></dt>
              <dd className="num text-[15px] font-semibold"><T>{slotTimes(t.time_slot)}</T></dd>
            </div>
            <div className="text-right">
              <dt className="text-[13px] font-medium text-muted"><T>Code</T></dt>
              <dd className="code text-[15px] font-semibold text-accent-strong">{t.code}</dd>
            </div>
          </dl>
          <div className="border-t border-hairline/50 px-5 py-3 text-sm font-semibold md:px-7">
            <span className="num"><T>{seatsLine(t)}</T></span>
          </div>
        </article>

        <aside className="space-y-4">
          <div className="card space-y-4 p-5">
            <SeatButton key={state} tableId={t.id} initial={state} passId={passId} full={full} waitlistOpen={spots} canLeave={!two && now.getTime() < Date.parse(t.starts_at)} />
            <p className="text-xs leading-relaxed text-muted">
              <T>Contact details stay hidden. Approved guests get a meetup pass with the place, the time window, and a 60-second
              check-in code.</T>
            </p>
          </div>
          <ShareMeetupPanel
            meetupId={t.id}
            title={t.title}
            place={t.place}
            city={t.city}
            cityLabel={cName}
            when={`${fmtDate(t.event_date)}, ${slotTimes(t.time_slot)}`}
          />
          <div className="surface space-y-2 p-5 text-sm leading-relaxed text-ink-soft">
            <p className="font-semibold text-ink">
              <T>Meet clean</T>
            </p>
            <p><T>Meet at the public place on this card, in the listed slot. Never send money, gifts or crypto to anyone you meet here.</T></p>
            <SafetyLink />
          </div>
          {country && <EmergencyCard city={cName} country={country} />}
          {user && state !== 'host' && <ReportButton kind="table" target={t.id} memberLabel="this host" />}
        </aside>
      </div>
    </div>
  );
}
