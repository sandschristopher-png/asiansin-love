import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublicTable } from '@/lib/board/data';
import { isToday } from '@/lib/board/expiry';
import { fmtDate, seatsLine, seatsOpen, slotTimes } from '@/lib/board/format';
import { cityName, label } from '@/lib/markets';
import { currentUser, serviceDb } from '@/lib/server/clients';
import { ReportButton } from '@/components/safety/ReportButton';
import { VenueMapLinks } from '@/components/board/VenueMapLinks';
import { ShareMeetupPanel } from '@/components/board/ShareBoardButton';
import { SeatButton, type SeatState } from './SeatButton';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string }> };

const GROUP: Record<string, string> = { one_on_one: '1-on-1', small_3_4: '3 to 4 people', small_5_6: '5 to 6 people' };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const t = await getPublicTable(id);
  if (!t) return { title: 'Meetup not found', robots: { index: false } };
  const cName = cityName(t.city);
  const title = `${t.title} | ${t.code}`;
  const description = `${label.chip(t.intent_tag)} at ${t.place}, ${cName}. ${fmtDate(t.event_date)}, ${slotTimes(t.time_slot)}.`;
  const url = `https://meetin.asia/meetups/${t.id}`;
  const cardImg = `/board/${t.city}/image`;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: false, follow: true },
    openGraph: {
      title,
      description,
      url,
      images: [{ url: cardImg, width: 1080, height: 1350, alt: `${cName} board on Meet in Asia` }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [cardImg] },
  };
}

async function viewerState(tableId: string, userId: string | null, full: boolean): Promise<{ state: SeatState; passId: string | null; hostId: string | null }> {
  if (!userId) return { state: 'anon', passId: null, hostId: null };
  const db = serviceDb();
  if (!db) return { state: full ? 'full' : 'none', passId: null, hostId: null };
  const [{ data: t }, { data: req }, { data: pass }] = await Promise.all([
    db.from('hangout_tables').select('host_id').eq('id', tableId).maybeSingle(),
    db.from('seat_requests').select('status').eq('table_id', tableId).eq('requester_id', userId).maybeSingle(),
    db.from('table_passes').select('id').eq('table_id', tableId).maybeSingle(),
  ]);
  const hostId = (t?.host_id as string | undefined) ?? null;
  if (hostId === userId) return { state: 'host', passId: (pass?.id as string | undefined) ?? null, hostId };
  const s = req?.status as string | undefined;
  if (s === 'approved') return { state: 'approved', passId: (pass?.id as string | undefined) ?? null, hostId };
  if (s === 'pending') return { state: 'pending', passId: null, hostId };
  if (s === 'declined') return { state: 'declined', passId: null, hostId };
  return { state: full ? 'full' : 'none', passId: null, hostId };
}

export default async function MeetupPage({ params, searchParams }: Props) {
  const [{ id }, { posted }] = await Promise.all([params, searchParams]);
  const [t, user] = await Promise.all([getPublicTable(id), currentUser()]);
  if (!t) notFound();
  const now = new Date();
  const { state, passId } = await viewerState(t.id, user?.id ?? null, seatsOpen(t) === 0);
  const today = isToday(t, t.city, now);
  const cName = cityName(t.city);
  const initial = (t.host_first_name.trim().slice(0, 1) || 'M').toUpperCase();

  return (
    <div className="mx-auto max-w-[1160px] px-5 sm:px-8 py-12 md:py-16">
      <nav className="mb-5 text-sm text-muted" aria-label="Breadcrumb">
        <Link href={`/cities/${t.city}`} className="link-quiet">{cName} board</Link>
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
            <p className="font-semibold text-ink">Your meetup is live on the {cName} board.</p>
            <p className="text-ink-soft">Share it below or check My board when seat requests come in.</p>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <article className="card overflow-hidden">
          <div className="space-y-4 p-5 md:p-7">
            <div className="meta flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-soft">
              <span>{label.chip(t.intent_tag)}</span>
              <span aria-hidden>·</span>
              <span>{GROUP[t.group_size] ?? t.group_size}</span>
              {today && (
                <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <span className="live-dot" aria-hidden />
                  Today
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
                  Hosted by <span className="font-semibold text-ink">{t.host_first_name}</span>
                </span>
                <span className="num flex items-center gap-1.5 text-ink">
                  <span className="live-dot" aria-hidden />
                  Met IRL: {t.host_met_irl}
                </span>
              </p>
            </div>
          </div>
          <div className="perforation" aria-hidden />
          <dl className="grid grid-cols-3 gap-3 px-5 py-4 md:px-7">
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Date</dt>
              <dd className="num text-[15px] font-semibold">{fmtDate(t.event_date)}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">{label.slot(t.time_slot)}</dt>
              <dd className="num text-[15px] font-semibold">{slotTimes(t.time_slot)}</dd>
            </div>
            <div className="text-right">
              <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Code</dt>
              <dd className="code text-[15px] font-semibold text-accent-strong">{t.code}</dd>
            </div>
          </dl>
          <div className="border-t border-hairline bg-mist px-5 py-3 text-sm font-semibold md:px-7">
            <span className="num">{seatsLine(t)}</span>
          </div>
        </article>

        <aside className="space-y-4">
          <div className="card space-y-4 p-5">
            <SeatButton tableId={t.id} initial={state} passId={passId} />
            <p className="text-xs leading-relaxed text-muted">
              Contact details stay hidden. Approved guests get a Meetup Pass with the place, the time window, and a 60-second
              check-in code.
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
              Meet clean
            </p>
            <p>Meet at the public place on this card, in the listed slot. Never send money, gifts or crypto to anyone you meet here.</p>
            <Link href="/safety" className="link-quiet">How we keep meetups safe</Link>
          </div>
          {user && state !== 'host' && <ReportButton kind="table" target={t.id} memberLabel="this host" />}
        </aside>
      </div>
    </div>
  );
}
