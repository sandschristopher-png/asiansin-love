import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { currentUser, serviceDb, sessionDb } from '@/lib/server/clients';
import { chatClosed, loadPass, passCode } from '@/lib/pass/server';
import { bookableDates } from '@/lib/board/expiry';
import { fmtDate } from '@/lib/board/format';
import { isDownToTwo } from '@/lib/board/expiry';
import { getMarket, isCitySlug, type CitySlug, type TimeSlot } from '@/lib/markets';
import { PassView, type PassNote, type PassPerson, type PassViewProps } from './PassView';
import { previewFixturesOn } from '@/lib/board/previewFlag';
import { PREVIEW_VIEWER, previewPass, type PreviewPass } from '@/lib/board/previewMember';
import { PreviewNotice } from '@/components/site/SectionHeading';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Meetup pass', robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ code?: string }> };

const NO_SHOW_HOURS = 48;

function timeIn(tz: string, iso: string): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true })
    .format(new Date(iso))
    .replace(':00 ', ' ');
}
function dateIn(tz: string, iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

export default async function PassPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { code } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const preview = previewFixturesOn();
  const user = preview ? PREVIEW_VIEWER : await currentUser();
  if (!user) redirect(`/join?returnTo=${encodeURIComponent(`/pass/${id}${code ? `?code=${code}` : ''}`)}`);
  const loaded = preview ? previewPass(id, new Date()) : await loadLive(id, user.id);
  if (!loaded) notFound();
  const { pass, cards: cardRows, notes: noteRows } = loaded;
  const first = (uid: string) => cardRows.find((c) => c.user_id === uid)?.display_name.split(/\s+/)[0] ?? 'Member';

  const myCity = cardRows.find((c) => c.user_id === user.id)?.city;
  const city: CitySlug = (isCitySlug(pass.city) ? pass.city : isCitySlug(myCity) ? myCity : 'cebu-city') as CitySlug;
  const tz = getMarket(city)?.timeZone ?? 'Asia/Manila';

  const now = new Date().getTime();
  const starts = pass.starts_at ? Date.parse(pass.starts_at) : null;
  const ends = pass.ends_at ? Date.parse(pass.ends_at) : null;
  const closed = pass.table?.status === 'cancelled' || pass.table?.status === 'hidden';
  const phase: PassViewProps['phase'] = closed ? 'closed' : !starts || !ends ? 'no_plan' : now < starts ? 'before' : now <= ends ? 'live' : 'after';
  const noShowOpen = pass.kind === 'table' && ends !== null && now > ends && now <= ends + NO_SHOW_HOURS * 3600_000;

  const people: PassPerson[] = pass.participants
    .map((p) => ({ user_id: p.user_id, name: first(p.user_id), role: p.role, checked_in: Boolean(p.checked_in_at), no_show: p.no_show }))
    .sort((a, b) => (a.role === 'host' ? -1 : b.role === 'host' ? 1 : 0));
  const t = pass.table;
  const mine = pass.participants.find((p) => p.user_id === user.id);
  const other = people.find((p) => p.user_id !== user.id);
  const two =
    t && other && mine && mine.role !== 'member' && isDownToTwo({ ...t, starts_at: pass.starts_at, ends_at: pass.ends_at }, people.length, people.some((p) => p.checked_in), new Date())
      ? { tableId: t.id, passId: pass.id, role: mine.role, other: other.name, city, date: t.event_date, slot: t.time_slot as TimeSlot }
      : null;
  const canLeave = t && mine?.role === 'guest' && !mine.checked_in_at && phase === 'before' ? t.id : null;
  const notes: PassNote[] = noteRows.map((n) => ({
    id: n.id,
    sender_id: n.sender_id,
    name: first(n.sender_id),
    body: n.body,
    time: `${dateIn(tz, n.created_at).slice(5)} ${timeIn(tz, n.created_at)}`,
  }));

  return (
    <>
    {preview && <PreviewNotice what="a sample meetup pass" />}
    <div className="mx-auto max-w-[1200px] px-4 py-8 md:px-6 md:py-12">
      <nav className="mb-5 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/me#passes" className="link-quiet">My board</Link>
        <span aria-hidden> / </span>
        <span className="code">{passCode(pass)}</span>
      </nav>
      <PassView
        passId={pass.id}
        me={user.id}
        kind={pass.kind}
        title={pass.table?.title ?? 'Coffee intro'}
        code={passCode(pass)}
        city={city}
        place={pass.place}
        window={pass.starts_at && pass.ends_at ? { day: fmtDate(dateIn(tz, pass.starts_at)), times: `${timeIn(tz, pass.starts_at)} to ${timeIn(tz, pass.ends_at)}` } : null}
        phase={phase}
        noShowOpen={noShowOpen}
        people={people}
        downToTwo={two}
        leaveTableId={canLeave}
        notes={notes}
        chatClosed={chatClosed(pass, now)}
        dates={bookableDates(city, new Date())}
        presetCode={typeof code === 'string' ? code.slice(0, 8) : null}
        videoCheck={process.env.NEXT_PUBLIC_VIDEO_CHECK_ENABLED === 'true'}
      />
    </div>
    </>
  );
}

/** The pass, its participants' first names and its visible messages, for a participant only. */
async function loadLive(id: string, userId: string): Promise<PreviewPass | null> {
  const [db, mine] = [serviceDb(), await sessionDb()];
  if (!db || !mine) return null;
  const pass = await loadPass(db, id, userId);
  if (!pass) return null;
  const ids = pass.participants.map((p) => p.user_id);
  const [{ data: cards }, { data: noteRows }] = await Promise.all([
    db.from('intro_cards').select('user_id, display_name, city').in('user_id', ids),
    // With the member's own session: row security shows the thread to people on this pass only, and hides blocked pairs.
    mine.from('pass_notes').select('id, sender_id, body, created_at').eq('pass_id', id).eq('status', 'visible').order('created_at', { ascending: false }).limit(200),
  ]);
  return {
    pass,
    cards: (cards ?? []) as PreviewPass['cards'],
    notes: ((noteRows ?? []) as PreviewPass['notes']).reverse(),
  };
}
