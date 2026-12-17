import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Bell, Ticket } from 'lucide-react';
import { currentUser } from '@/lib/server/clients';
import { getMyCard, getTrust, signPhotos } from '@/lib/board/data';
import { getMyBoard } from '@/lib/board/me';
import { previewFixturesOn } from '@/lib/board/previewFlag';
import { PREVIEW_VIEWER, previewMyBoard, previewMyCard, previewTrust } from '@/lib/board/previewMember';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { WebOnly } from '@/components/billing/WebOnly';
import { daysLeft, isIntroLive } from '@/lib/board/expiry';
import { fmtDate, slotTimes } from '@/lib/board/format';
import { cityName, OPENERS } from '@/lib/markets';
import { hasLocalPass, isNativeShellUserAgent, LOCAL_PASS_NAME } from '@/lib/billing/entitlements';
import { IntroCardEditor } from './IntroCardEditor';
import { CancelTable, IntroResponse, ManageLocalPass, SeatDecision, SignOutButton, StillAroundButton } from './MeActions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My board', robots: { index: false, follow: false } };

const fmtWhen = (iso: string | null) => {
  if (!iso) return 'Plan not set';
  const d = new Date(iso);
  return `${d.toISOString().slice(0, 10)}`;
};

export default async function MePage() {
  const preview = previewFixturesOn();
  const user = preview ? PREVIEW_VIEWER : await currentUser();
  if (!user) redirect('/join?returnTo=%2Fme');
  const now = new Date();
  const [card, trust, board] = preview
    ? [previewMyCard(now), previewTrust(), previewMyBoard(now)]
    : await Promise.all([getMyCard(user.id), getTrust(user.id), getMyBoard(user.id)]);
  const photos = await signPhotos([card?.photo_url ?? null]);
  const live = card ? isIntroLive(card, now) : false;
  const left = card ? daysLeft(card, now) : 0;
  const cooldown = trust.cooldown_until && Date.parse(trust.cooldown_until) > now.getTime() ? trust.cooldown_until : null;
  const native = isNativeShellUserAgent((await headers()).get('user-agent'));
  const pass = hasLocalPass(board.subscription, now);
  const pendingTotal = board.hosted.reduce((n, t) => n + t.requests.filter((r) => r.status === 'pending').length, 0);

  return (
    <>
    {preview && <PreviewNotice what="sample member data" />}
    <div className="mx-auto max-w-[1200px] px-4 py-8 md:px-6 md:py-12">
      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <p className="mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-strong">My board</p>
          <h1 className="text-[32px] font-bold tracking-[-0.02em]">{card ? `Hi, ${card.display_name.split(/\s+/)[0]}` : 'Welcome to Meet in Asia'}</h1>
          <dl className="mono flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <div className="flex items-center gap-1.5">
              <span className="live-dot" aria-hidden />
              <dt className="text-muted">Met IRL</dt>
              <dd className="font-semibold">{trust.met_irl_count}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-muted">Requests waiting</dt>
              <dd className="font-semibold">{pendingTotal}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-muted">Hellos waiting</dt>
              <dd className="font-semibold">{board.intros.length}</dd>
            </div>
          </dl>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/tables/new" className="btn-primary">+ Open a table</Link>
          {card && <Link href={`/members/${card.city}`} className="btn-secondary">Who is around</Link>}
        </div>
      </header>

      {cooldown && (
        <p className="surface mb-6 p-4 text-sm text-ink" role="status">
          Seat requests are paused until <span className="mono">{cooldown.slice(0, 10)}</span> after two no-shows in 30 days. You can still host and
          say hi.
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section id="card" className="card scroll-mt-24 p-5 md:p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">Intro Card</h2>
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
            <IntroCardEditor card={card} photoUrl={card?.photo_url ? photos.get(card.photo_url) ?? null : null} />
          </section>

          <section id="tables" className="scroll-mt-24 space-y-4">
            <h2 id="requests" className="scroll-mt-24 text-xl font-semibold">Tables you host</h2>
            {board.hosted.length === 0 && <p className="surface p-4 text-sm text-ink-soft">No tables yet. One open table at a time is free, forever.</p>}
            {board.hosted.map((t) => (
              <article key={t.id} className="card overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div>
                    <Link href={`/tables/${t.id}`} className="font-semibold text-ink hover:text-accent-strong">{t.title}</Link>
                    <p className="mono mt-1 text-xs text-ink-soft">
                      {t.code} | {fmtDate(t.event_date)} | {slotTimes(t.time_slot)} | {cityName(t.city)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {t.pass_id && <Link href={`/pass/${t.pass_id}`} className="btn-secondary"><Ticket aria-hidden className="h-4 w-4" /> Table Pass</Link>}
                    {(t.status === 'open' || t.status === 'full') && Date.parse(t.ends_at) > now.getTime() && <CancelTable tableId={t.id} />}
                  </div>
                </div>
                {t.requests.length > 0 && (
                  <ul className="divide-y divide-hairline border-t border-hairline bg-mist">
                    {t.requests.map((r) => (
                      <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink">
                            {r.name} <span className="font-normal text-muted">| {r.district}</span>{' '}
                            <span className="mono text-xs font-normal">Met IRL: {r.met_irl}</span>
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">{r.intro}</p>
                        </div>
                        {r.status === 'pending' ? <SeatDecision requestId={r.id} /> : <span className="tag tag-accent">Approved</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </section>

          <section id="intros" className="scroll-mt-24 space-y-4">
            <h2 className="text-xl font-semibold">Hellos for you</h2>
            {board.intros.length === 0 && <p className="surface p-4 text-sm text-ink-soft">No hellos waiting. Declining is silent; the sender is never told.</p>}
            {board.intros.map((i) => (
              <article key={i.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {i.name} <span className="font-normal text-muted">| {i.district}</span>
                  </p>
                  <p className="mt-1 text-sm text-ink">&ldquo;{OPENERS.find((o) => o.key === i.opener)?.label}&rdquo;</p>
                  {i.note && <p className="mt-1 text-sm text-ink-soft">{i.note}</p>}
                </div>
                <IntroResponse introId={i.id} />
              </article>
            ))}
          </section>
        </div>

        <aside className="space-y-6">
          <section id="passes" className="card scroll-mt-24 p-5">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Ticket aria-hidden className="h-4 w-4 text-accent" /> Table Passes
            </h2>
            {board.passes.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">Approved seats and accepted hellos show up here.</p>
            ) : (
              <ul className="mt-3 divide-y divide-hairline">
                {board.passes.map((p) => (
                  <li key={p.id}>
                    <Link href={`/pass/${p.id}`} className="block py-3 hover:text-accent-strong">
                      <span className="block text-sm font-semibold">{p.title}</span>
                      <span className="mono block text-xs text-ink-soft">
                        {p.code ?? 'Intro'} | {p.starts_at ? fmtWhen(p.starts_at) : 'Plan not set'} | with {p.with_names.join(', ') || 'your host'}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {board.requests.filter((r) => r.status === 'pending').length > 0 && (
              <div className="mt-4 border-t border-hairline pt-3">
                <h3 className="text-sm font-semibold">Seats you asked for</h3>
                <ul className="mt-2 space-y-1.5">
                  {board.requests
                    .filter((r) => r.status === 'pending')
                    .map((r) => (
                      <li key={r.table_id} className="text-sm">
                        <Link href={`/tables/${r.table_id}`} className="link">{r.title}</Link>{' '}
                        <span className="mono text-xs text-muted">{r.code} | waiting</span>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Bell aria-hidden className="h-4 w-4 text-accent" /> Updates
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

          <section id="local-pass" className="surface scroll-mt-24 p-5">
            <h2 className="text-lg font-semibold">{LOCAL_PASS_NAME}</h2>
            {pass ? (
              <>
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
              </>
            ) : (
              <p className="mt-2 text-sm text-ink-soft">
                Optional: up to 3 open tables and posting in all three cities. Everything else, including Met IRL, stays free.{' '}
                {!native && (
                  <WebOnly>
                    <Link href="/plus" className="link">See Local Pass</Link>
                  </WebOnly>
                )}
              </p>
            )}
          </section>

          <section className="space-y-2 p-1 text-sm">
            <p className="text-muted">Signed in as {user.email ?? 'member'}</p>
            <div className="flex flex-wrap gap-2">
              <SignOutButton />
              <Link href="/delete-account" className="btn-quiet">Delete account</Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
    </>
  );
}
