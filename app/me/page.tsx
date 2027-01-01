import { T } from '@/components/i18n/T';
import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Bell, CalendarDays, MessageCircle, Ticket } from 'lucide-react';
import { currentUser } from '@/lib/server/clients';
import { getMyCard, getTrust, signPhotos } from '@/lib/board/data';
import { getMyBoard, type HostedTable } from '@/lib/board/me';
import { previewFixturesOn } from '@/lib/board/previewFlag';
import { PREVIEW_VIEWER, previewMyBoard, previewMyCard, previewTrust } from '@/lib/board/previewMember';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { WebOnly } from '@/components/billing/WebOnly';
import { daysLeft, isIntroLive } from '@/lib/board/expiry';
import { fmtDate, slotTimes } from '@/lib/board/format';
import { cityName, OPENERS, type TimeSlot } from '@/lib/markets';
import { hasLocalPass, isNativeShellUserAgent, LOCAL_PASS_NAME } from '@/lib/billing/entitlements';
import { MarkAllRead, NoticeList } from '@/components/notifications/NoticeList';
import { ChatButton } from '@/components/chat/ChatButton';
import { IntroCardEditor } from './IntroCardEditor';
import { CancelMeetup, DownToTwo, MoveMeetup } from '@/components/board/SeatChanges';
import { DistrictAlertsControl } from '@/components/me/DistrictAlertsControl';
import { IntroResponse, ManageLocalPass, RepeatMeetupButton, SeatDecision, SignOutButton, StillAroundButton } from './MeActions';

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
function HostedRow({
  t,
  past = false,
  downToTwo = false,
  canRepeat = false,
}: {
  t: HostedTable;
  past?: boolean;
  downToTwo?: boolean;
  canRepeat?: boolean;
}) {
  const live = !past && (t.status === 'open' || t.status === 'full');
  const status = HOSTED_STATUS[t.status] ?? t.status;
  // A past meetup keeps its approved guests; a request nobody answered can no longer be decided.
  const requests = past ? t.requests.filter((r) => r.status === 'approved') : t.requests;
  const body = (
    <span className="min-w-0 space-y-1">
      <span className="meta block text-ink-soft"><T>{cityName(t.city)}</T> · <T>{fmtDate(t.event_date)}</T> · <T>{slotTimes(t.time_slot)}</T></span>
      <span className="block text-[17px] font-semibold leading-snug tracking-[-0.015em] text-ink">{t.title}</span>
      <span className="block text-[14px] text-muted">
        {t.place}
        {t.is_private && <> · <T>Private invite</T></>}
        {live && <> · <T>{status}</T></>}
      </span>
    </span>
  );
  return (
    <li className="border-b border-hairline/50 py-4 last:border-b-0 last:pb-0">
      {live ? (
        <Link href={`/meetups/${t.id}`} className="press group flex items-start justify-between gap-4 rounded-[8px]">
          {body}
          <span className="flex-none text-[14px] font-medium text-accent-strong underline-offset-4 group-hover:underline"><T>Manage</T></span>
        </Link>
      ) : (
        <div className="flex items-start justify-between gap-4">
          {body}
          <span className="flex-none text-[14px] font-medium text-muted"><T>{past && t.status !== 'cancelled' ? 'Past' : status}</T></span>
        </div>
      )}
      {(t.pass_id || live || canRepeat) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {t.pass_id && <Link href={`/pass/${t.pass_id}`} className="btn-secondary"><Ticket aria-hidden className="h-4 w-4" /> <T>Pass</T></Link>}
          {t.pass_id && <ChatButton passId={t.pass_id} />}
          {canRepeat && <RepeatMeetupButton tableId={t.id} />}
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
                  {r.name} <span className="font-normal text-muted">| <T>{r.district}</T></span>{' '}
                  <span className="num text-xs font-normal"><T>{`Met IRL: ${r.met_irl}`}</T></span>
                </p>
                <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">{r.intro}</p>
              </div>
              {r.status === 'pending' ? <SeatDecision requestId={r.id} full={t.status === 'full'} /> : <span className="flex-none text-[13px] font-medium text-accent-strong"><T>Approved</T></span>}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default async function MePage({ searchParams }: { searchParams: Promise<{ localpass?: string }> }) {
  const { localpass } = await searchParams;
  const preview = previewFixturesOn();
  const user = preview ? PREVIEW_VIEWER : await currentUser();
  if (!user) redirect('/join?returnTo=%2Fme');
  const now = new Date();
  const [card, trust, board] = preview
    ? [previewMyCard(now), previewTrust(), previewMyBoard(now)]
    : await Promise.all([getMyCard(user.id), getTrust(user.id), getMyBoard(user.id, user.email)]);
  const photos = await signPhotos([card?.photo_url ?? null]);
  const live = card ? isIntroLive(card, now) : false;
  const left = card ? daysLeft(card, now) : 0;
  const cooldown = trust.cooldown_until && Date.parse(trust.cooldown_until) > now.getTime() ? trust.cooldown_until : null;
  const native = isNativeShellUserAgent((await headers()).get('user-agent'));
  const pass = hasLocalPass(board.subscription, now);
  const pastDue = !pass && board.subscription?.status === 'past_due';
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
          <h1 className="text-[32px] font-semibold tracking-[-0.02em]">{card ? <T vars={{ name: card.display_name.split(/\s+/)[0] }}>{'Hi, {name}'}</T> : <T>Welcome to Meet in Asia</T>}</h1>
          {stats.length > 0 && (
            <dl className="num flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {stats.map((s) => (
                <div key={s.label} className="flex gap-1.5">
                  <dt className="text-muted"><T>{s.label}</T></dt>
                  <dd className="font-semibold">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/meetups/new" className="btn-primary"><T>Post a meetup</T></Link>
          {card && <Link href={`/members/${card.city}`} className="btn-secondary"><T>Who is around</T></Link>}
        </div>
      </header>

      {localpass === 'welcome' && (
        <p className="surface mb-6 p-4 text-sm text-ink" role="status">
          <T>
            {pass
              ? 'Your Local Pass is active.'
              : 'Payment received. Your Local Pass is activating now. Refresh in a moment if it has not appeared yet.'}
          </T>
        </p>
      )}

      {cooldown && (
        <p className="surface mb-6 p-4 text-sm text-ink" role="status">
          <T vars={{ date: cooldown.slice(0, 10) }} slots={{ num: { className: 'num' } }}>
            {'Seat requests are paused until <num>{date}</num> after two no-shows in 30 days. You can still host and say hi.'}
          </T>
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
              <h2 className="text-lg font-semibold"><T>Intro card</T></h2>
              <p className="mt-1 text-sm text-ink-soft">
                <T tr={card ? { city: cityName(card.city) } : undefined} vars={{ n: left }}>
                  {!card
                    ? 'Post a card so hosts know who is asking for a seat. Visible to signed-in members only.'
                    : live
                      ? left === 1
                        ? 'Live in {city} for {n} more day.'
                        : 'Live in {city} for {n} more days.'
                      : card.moderation_status === 'hidden'
                        ? 'Hidden while our team reviews a report.'
                        : 'Hidden after 7 days. Tap Still around to show it again for 7 days.'}
                </T>
              </p>
            </div>
            {card && card.moderation_status === 'active' && <StillAroundButton live={live} />}
          </div>
          <IntroCardEditor card={card} photoUrl={card?.photo_url ? photos.get(card.photo_url) ?? null : null} />
        </section>

          <section id="updates" className="card order-1 scroll-mt-24 p-5 md:p-6 lg:order-none">
            <div className="flex min-h-10 items-center justify-between gap-3">
              <h2 className="flex items-center gap-3 text-lg font-semibold">
                <span className="icon-circle" aria-hidden="true"><Bell className="h-4 w-4" /></span> <T>Updates</T>
              </h2>
              <MarkAllRead initialUnread={board.notifications.filter((n) => !n.is_read).length} />
            </div>
            <NoticeList initial={board.notifications} />
          </section>

          <section className="order-2 flex flex-wrap items-center justify-between gap-x-4 px-5 text-sm md:px-6 lg:order-none">
            <p className="text-muted">{user.email ? <T vars={{ email: user.email }}>{'Signed in as {email}'}</T> : <T>Signed in as member</T>}</p>
            <SignOutButton />
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <section id="meetups" className="card scroll-mt-24 p-5 md:p-6">
            <h2 id="requests" className="flex scroll-mt-24 items-center gap-3 text-lg font-semibold">
              <span className="icon-circle" aria-hidden="true"><CalendarDays className="h-4 w-4" /></span> <T>Meetups you host</T>
            </h2>
            {upcoming.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">
                <T>{past.length > 0 ? 'Nothing coming up.' : 'No meetup cards yet.'}</T> <T>One open meetup at a time is free, forever.</T>
              </p>
            ) : (
              <ul className="mt-1">
                {upcoming.map((t) => (
                  <HostedRow key={t.id} t={t} downToTwo={twos.some((x) => x.tableId === t.id)} canRepeat={pass && t.status !== 'hidden'} />
                ))}
              </ul>
            )}
            {past.length > 0 && (
              <details className="mt-4 border-t border-hairline/50 pt-3">
                <summary className="num w-fit cursor-pointer rounded-[6px] py-1.5 text-sm font-medium text-muted hover:text-ink"><T>{`Past meetups (${past.length})`}</T></summary>
                <ul>
                  {past.map((t) => (
                    <HostedRow key={t.id} t={t} past canRepeat={pass && t.status !== 'hidden'} />
                  ))}
                </ul>
              </details>
            )}
          </section>

          <section id="intros" className="card scroll-mt-24 p-5 md:p-6">
            <h2 className="flex items-center gap-3 text-lg font-semibold">
              <span className="icon-circle" aria-hidden="true"><MessageCircle className="h-4 w-4" /></span> <T>Hellos for you</T>
            </h2>
            {board.intros.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft"><T>No hellos waiting. Declining is silent; the sender is never told.</T></p>
            ) : (
              <ul className="mt-1">
                {board.intros.map((i) => (
                  <li key={i.id} className="border-b border-hairline/50 flex flex-col gap-3 py-4 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {i.name} <span className="font-normal text-muted">| <T>{i.district}</T></span>
                      </p>
                      <p className="mt-1 text-sm text-ink">&ldquo;<T>{OPENERS.find((o) => o.key === i.opener)?.label ?? ''}</T>&rdquo;</p>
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
              <span className="icon-circle" aria-hidden="true"><Ticket className="h-4 w-4" /></span> <T>Meetup passes</T>
            </h2>
            {board.passes.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft"><T>Approved seats and accepted hellos show up here.</T></p>
            ) : (
              <ul className="mt-3 divide-y divide-hairline/50">
                {board.passes.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 pb-3 sm:flex-nowrap sm:pb-0">
                    <Link href={`/pass/${p.id}`} className="block min-w-0 flex-1 basis-full py-3 hover:text-accent-strong sm:basis-auto">
                      <span className="block text-sm font-semibold">{p.kind === 'intro' ? <T>{p.title}</T> : p.title}</span>
                      <span className="num block text-xs text-ink-soft">
                        {p.code ? <span className="code">{p.code}</span> : <T>Intro</T>} | <T>{fmtWhen(p.starts_at)}</T> | {p.with_names.length > 0 ? <T vars={{ names: p.with_names.join(', ') }}>{'with {names}'}</T> : <T>with your host</T>}
                      </span>
                    </Link>
                    <ChatButton passId={p.id} label={p.kind === 'table' ? undefined : 'Notes'} />
                  </li>
                ))}
              </ul>
            )}
            {board.requests.filter((r) => r.status === 'pending' || r.status === 'waitlisted').length > 0 && (
              <div className="mt-4 border-t border-hairline/50 pt-3">
                <h3 className="text-sm font-semibold"><T>Seats you asked for</T></h3>
                <ul className="mt-2 space-y-1.5">
                  {board.requests
                    .filter((r) => r.status === 'pending' || r.status === 'waitlisted')
                    .map((r) => (
                      <li key={r.table_id} className="text-sm">
                        <Link href={`/meetups/${r.table_id}`} className="link-quiet">{r.title}</Link>{' '}
                        <span className="text-xs text-muted"><span className="code">{r.code}</span> | <T>{r.status === 'waitlisted' ? 'on the waitlist' : 'waiting'}</T></span>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>

          {/* Local Pass card appears for active and past_due members so they can manage billing or district alerts;
              nobody else sees any Local Pass pitch on My board. */}
          {(pass || pastDue) && (
            <section id="local-pass" className="surface scroll-mt-24 p-5">
              <h2 className="text-lg font-semibold">{LOCAL_PASS_NAME}</h2>
              {pastDue ? (
                <p className="mt-2 text-sm text-ink-soft">
                  <T>Your Local Pass payment is past due. Update your payment method to keep it active.</T>
                </p>
              ) : (
                <p className="mt-2 text-sm text-ink-soft">
                  <T>{board.subscription?.plan === 'monthly' ? 'Active, monthly.' : board.subscription?.plan === 'annual' ? 'Active, annual.' : 'Active.'}</T>{' '}
                  {board.subscription?.current_period_end && (
                    <T vars={{ date: board.subscription.current_period_end.slice(0, 10) }}>{board.subscription.cancel_at_period_end ? 'Ends on {date}.' : 'Renews on {date}.'}</T>
                  )}
                </p>
              )}
              {!native && (
                <WebOnly>
                  <div className="mt-3">
                    <ManageLocalPass />
                  </div>
                </WebOnly>
              )}
              {pass && <DistrictAlertsControl initialAlerts={board.districtAlerts} defaultCity={card?.city ?? 'manila'} />}
            </section>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
