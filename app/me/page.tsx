import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Bell, CalendarDays, MessageCircle, Ticket } from 'lucide-react';
import { currentUser } from '@/lib/server/clients';
import { getMyCard, getTrust, signPhotos } from '@/lib/board/data';
import { hasBirthYear } from '@/lib/server/birthYear';
import { getMyBoard, type HostedTable } from '@/lib/board/me';
import { previewFixturesOn } from '@/lib/board/previewFlag';
import { PREVIEW_VIEWER, previewMyBoard, previewMyCard, previewTrust } from '@/lib/board/previewMember';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { WebOnly } from '@/components/billing/WebOnly';
import { daysLeft, isIntroLive } from '@/lib/board/expiry';
import { fmtDate, slotTimes } from '@/lib/board/format';
import { cityName, OPENERS, type TimeSlot } from '@/lib/markets';
import { hasLocalPass, isNativeShellUserAgent, LOCAL_PASS_NAME } from '@/lib/billing/entitlements';
import { IntroCardEditor } from './IntroCardEditor';
import { CancelMeetup, DownToTwo, MoveMeetup } from '@/components/board/SeatChanges';
import { IntroResponse, ManageLocalPass, SeatDecision, SignOutButton, StillAroundButton } from './MeActions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My board', robots: { index: false, follow: false } };

const fmtWhen = (iso: string | null) => {
  if (!iso) return 'Time not set';
  return fmtDate(new Date(iso).toISOString().slice(0, 10));
};

const HOSTED_STATUS: Record<string, string> = { open: 'Open', full: 'Full', cancelled: 'Cancelled', hidden: 'Under review' };

/**
 * One meetup you host, as a ruled row in the same order as /meetups: city, day and time, then the title, then the place.
 * Open and full meetups link to their page. Past, cancelled and hidden ones have no public page, so they are plain text.
 */
function HostedRow({ t, past = false, downToTwo = false }: { t: HostedTable; past?: boolean; downToTwo?: boolean }) {
  const live = !past && (t.status === 'open' || t.status === 'full');
  const status = HOSTED_STATUS[t.status] ?? t.status;
  // A past meetup keeps its approved guests; a request nobody answered can no longer be decided.
  const requests = past ? t.requests.filter((r) => r.status === 'approved') : t.requests;
  const body = (
    <span className="min-w-0 space-y-1">
      <span className="meta block text-ink-soft">{[cityName(t.city), fmtDate(t.event_date), slotTimes(t.time_slot)].join(' · ')}</span>
      <span className="block text-[17px] font-semibold leading-snug tracking-[-0.015em] text-ink">{t.title}</span>
      <span className="block text-[14px] text-muted">{live ? `${t.place} · ${status}` : t.place}</span>
    </span>
  );
  return (
    <li className="border-b border-hairline/50 py-4 last:border-b-0 last:pb-0">
      {live ? (
        <Link href={`/meetups/${t.id}`} className="press group flex items-start justify-between gap-4 rounded-[8px]">
          {body}
          <span className="flex-none text-[14px] font-medium text-accent-strong underline-offset-4 group-hover:underline">Manage</span>
        </Link>
      ) : (
        <div className="flex items-start justify-between gap-4">
          {body}
          <span className="flex-none text-[14px] font-medium text-muted">{past && t.status !== 'cancelled' ? 'Past' : status}</span>
        </div>
      )}
      {(t.pass_id || live) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {t.pass_id && <Link href={`/pass/${t.pass_id}`} className="btn-secondary"><Ticket aria-hidden className="h-4 w-4" /> Meetup pass</Link>}
          {live && !downToTwo && <MoveMeetup tableId={t.id} city={t.city} date={t.event_date} slot={t.time_slot as TimeSlot} />}
          {live && !downToTwo && <CancelMeetup tableId={t.id} />}
        </div>
      )}
      {requests.length > 0 && (
        <ul className="mt-4 divide-y divide-hairline/50 border-t border-hairline/50">
          {requests.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 py-3 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  {r.name} <span className="font-normal text-muted">| {r.district}</span>{' '}
                  <span className="num text-xs font-normal">Met IRL: {r.met_irl}</span>
                </p>
                <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">{r.intro}</p>
              </div>
              {r.status === 'pending' ? <SeatDecision requestId={r.id} full={t.status === 'full'} /> : <span className="flex-none text-[13px] font-medium text-accent-strong">Approved</span>}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default async function MePage() {
  const preview = previewFixturesOn();
  const user = preview ? PREVIEW_VIEWER : await currentUser();
  if (!user) redirect('/join?returnTo=%2Fme');
  const now = new Date();
  const [card, trust, board, hasYear] = preview
    ? [previewMyCard(now), previewTrust(), previewMyBoard(now), true]
    : await Promise.all([getMyCard(user.id), getTrust(user.id), getMyBoard(user.id), hasBirthYear(user.id)]);
  const photos = await signPhotos([card?.photo_url ?? null]);
  const live = card ? isIntroLive(card, now) : false;
  const left = card ? daysLeft(card, now) : 0;
  const cooldown = trust.cooldown_until && Date.parse(trust.cooldown_until) > now.getTime() ? trust.cooldown_until : null;
  const native = isNativeShellUserAgent((await headers()).get('user-agent'));
  const pass = hasLocalPass(board.subscription, now);
  // Nothing is deleted: meetups whose time slot has ended move to a collapsed list, newest first.
  const isPast = (t: HostedTable) => Date.parse(t.ends_at) <= now.getTime();
  const upcoming = board.hosted.filter((t) => !isPast(t));
  const past = board.hosted.filter(isPast).reverse();
  const twos = board.passes.flatMap((p) => (p.down_to_two ? [p.down_to_two] : []));
  const pendingTotal = upcoming.reduce((n, t) => n + t.requests.filter((r) => r.status === 'pending').length, 0);
  const stats = [
    { label: 'Met IRL', value: trust.met_irl_count },
    { label: 'Requests waiting', value: pendingTotal },
    { label: 'Hellos waiting', value: board.intros.length },
  ].filter((s) => s.value > 0);

  return (
    <>
    {preview && <PreviewNotice what="sample member data" />}
    <div className="mx-auto max-w-[1160px] px-5 sm:px-8 py-12 md:py-16">
      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <h1 className="text-[32px] font-semibold tracking-[-0.02em]">{card ? `Hi, ${card.display_name.split(/\s+/)[0]}` : 'Welcome to Meet in Asia'}</h1>
          {stats.length > 0 && (
            <dl className="num flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {stats.map((s) => (
                <div key={s.label} className="flex gap-1.5">
                  <dt className="text-muted">{s.label}</dt>
                  <dd className="font-semibold">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/meetups/new" className="btn-primary">Post a meetup</Link>
          {card && <Link href={`/members/${card.city}`} className="btn-secondary">Who is around</Link>}
        </div>
      </header>

      {card && !hasYear && (
        <p className="surface mb-6 p-4 text-sm text-ink" role="status">
          Add your birth year to <a href="#card" className="link">your intro card</a> to host or join meetups.
        </p>
      )}

      {cooldown && (
        <p className="surface mb-6 p-4 text-sm text-ink" role="status">
          Seat requests are paused until <span className="num">{cooldown.slice(0, 10)}</span> after two no-shows in 30 days. You can still host and
          say hi.
        </p>
      )}

      {twos.length > 0 && (
        <div className="mb-6 space-y-4">
          {twos.map((x) => (
            <DownToTwo key={x.tableId} {...x} />
          ))}
        </div>
      )}

      {/* Two even columns of flat white sheets: your card, updates and account on the left, everything that needs you on the
          right. On phones the left column dissolves, so updates and account follow the meetups instead of the card. */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
        <section id="card" className="card min-w-0 scroll-mt-24 p-5 md:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Intro card</h2>
              <p className="mt-1 text-sm text-ink-soft">
                {!card
                  ? 'Post a card so hosts know who is asking for a seat. Visible to signed-in members only.'
                  : live
                    ? `Live in ${cityName(card.city)} for ${left} more ${left === 1 ? 'day' : 'days'}.`
                    : card.moderation_status === 'hidden'
                      ? 'Hidden while our team reviews a report.'
                      : 'Hidden after 7 days. Tap Still around to show it again for 7 days.'}
              </p>
            </div>
            {card && card.moderation_status === 'active' && <StillAroundButton live={live} />}
          </div>
          <IntroCardEditor askBirthYear={!hasYear} card={card} photoUrl={card?.photo_url ? photos.get(card.photo_url) ?? null : null} />
        </section>

          <section id="updates" className="card order-1 scroll-mt-24 p-5 md:p-6 lg:order-none">
            <h2 className="flex items-center gap-3 text-lg font-semibold">
              <span className="icon-circle" aria-hidden="true"><Bell className="h-4 w-4" /></span> Updates
            </h2>
            {board.notifications.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">Nothing new.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {board.notifications.map((n) => (
                  <li key={n.id} className="text-sm">
                    <Link href={n.link_url || '/me'} className={n.is_read ? 'text-ink-soft hover:text-accent-strong' : 'font-semibold text-ink hover:text-accent-strong'}>
                      {n.title}
                    </Link>
                    {n.description && <p className="text-xs text-muted">{n.description}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="order-2 flex flex-wrap items-center justify-between gap-x-4 px-5 text-sm md:px-6 lg:order-none">
            <p className="text-muted">Signed in as {user.email ?? 'member'}</p>
            <SignOutButton />
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <section id="meetups" className="card scroll-mt-24 p-5 md:p-6">
            <h2 id="requests" className="flex scroll-mt-24 items-center gap-3 text-lg font-semibold">
              <span className="icon-circle" aria-hidden="true"><CalendarDays className="h-4 w-4" /></span> Meetups you host
            </h2>
            {upcoming.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">
                {past.length > 0 ? 'Nothing coming up.' : 'No meetup cards yet.'} One open meetup at a time is free, forever.
              </p>
            ) : (
              <ul className="mt-1">
                {upcoming.map((t) => (
                  <HostedRow key={t.id} t={t} downToTwo={twos.some((x) => x.tableId === t.id)} />
                ))}
              </ul>
            )}
            {past.length > 0 && (
              <details className="mt-4 border-t border-hairline/50 pt-3">
                <summary className="num w-fit cursor-pointer rounded-[6px] py-1.5 text-sm font-medium text-muted hover:text-ink">Past meetups ({past.length})</summary>
                <ul>
                  {past.map((t) => (
                    <HostedRow key={t.id} t={t} past />
                  ))}
                </ul>
              </details>
            )}
          </section>

          <section id="intros" className="card scroll-mt-24 p-5 md:p-6">
            <h2 className="flex items-center gap-3 text-lg font-semibold">
              <span className="icon-circle" aria-hidden="true"><MessageCircle className="h-4 w-4" /></span> Hellos for you
            </h2>
            {board.intros.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">No hellos waiting. Declining is silent; the sender is never told.</p>
            ) : (
              <ul className="mt-1">
                {board.intros.map((i) => (
                  <li key={i.id} className="border-b border-hairline/50 flex flex-col gap-3 py-4 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {i.name} <span className="font-normal text-muted">| {i.district}</span>
                      </p>
                      <p className="mt-1 text-sm text-ink">&ldquo;{OPENERS.find((o) => o.key === i.opener)?.label}&rdquo;</p>
                      {i.note && <p className="mt-1 text-sm text-ink-soft">{i.note}</p>}
                    </div>
                    <IntroResponse introId={i.id} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="passes" className="card scroll-mt-24 p-5 md:p-6">
            <h2 className="flex items-center gap-3 text-lg font-semibold">
              <span className="icon-circle" aria-hidden="true"><Ticket className="h-4 w-4" /></span> Meetup passes
            </h2>
            {board.passes.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">Approved seats and accepted hellos show up here.</p>
            ) : (
              <ul className="mt-3 divide-y divide-hairline/50">
                {board.passes.map((p) => (
                  <li key={p.id}>
                    <Link href={`/pass/${p.id}`} className="block py-3 hover:text-accent-strong">
                      <span className="block text-sm font-semibold">{p.title}</span>
                      <span className="num block text-xs text-ink-soft">
                        {p.code ? <span className="code">{p.code}</span> : 'Intro'} | {p.starts_at ? fmtWhen(p.starts_at) : 'Time not set'} | with {p.with_names.join(', ') || 'your host'}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {board.requests.filter((r) => r.status === 'pending' || r.status === 'waitlisted').length > 0 && (
              <div className="mt-4 border-t border-hairline/50 pt-3">
                <h3 className="text-sm font-semibold">Seats you asked for</h3>
                <ul className="mt-2 space-y-1.5">
                  {board.requests
                    .filter((r) => r.status === 'pending' || r.status === 'waitlisted')
                    .map((r) => (
                      <li key={r.table_id} className="text-sm">
                        <Link href={`/meetups/${r.table_id}`} className="link-quiet">{r.title}</Link>{' '}
                        <span className="text-xs text-muted"><span className="code">{r.code}</span> | {r.status === 'waitlisted' ? 'on the waitlist' : 'waiting'}</span>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>

          {/* Paid plans are switched off. The card only appears for a member who still has an active Local Pass, so
              they can manage or cancel it; nobody else sees any Local Pass copy. */}
          {pass && (
            <section id="local-pass" className="surface scroll-mt-24 p-5">
              <h2 className="text-lg font-semibold">{LOCAL_PASS_NAME}</h2>
              <p className="mt-2 text-sm text-ink-soft">
                Active{board.subscription?.plan ? `, ${board.subscription.plan}` : ''}.{' '}
                {board.subscription?.current_period_end &&
                  `${board.subscription.cancel_at_period_end ? 'Ends' : 'Renews'} on ${board.subscription.current_period_end.slice(0, 10)}.`}
              </p>
              {!native && (
                <WebOnly>
                  <div className="mt-3">
                    <ManageLocalPass />
                  </div>
                </WebOnly>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
