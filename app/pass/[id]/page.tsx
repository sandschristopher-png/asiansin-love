import { T } from '@/components/i18n/T';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { currentUser } from '@/lib/server/clients';
import { passCode } from '@/lib/pass/server';
import { loadPassCards, passBasics } from '@/lib/pass/thread';
import { bookableDates } from '@/lib/board/expiry';
import { isDownToTwo } from '@/lib/board/expiry';
import type { TimeSlot } from '@/lib/markets';
import { PassView, type PassPerson } from './PassView';
import { previewFixturesOn } from '@/lib/board/previewFlag';
import { PREVIEW_VIEWER } from '@/lib/board/previewMember';
import { PreviewNotice } from '@/components/site/SectionHeading';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Meetup pass', robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ code?: string }> };

const NO_SHOW_HOURS = 48;

export default async function PassPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { code } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const preview = previewFixturesOn();
  const user = preview ? PREVIEW_VIEWER : await currentUser();
  if (!user) redirect(`/join?returnTo=${encodeURIComponent(`/pass/${id}${code ? `?code=${code}` : ''}`)}`);
  const loaded = await loadPassCards(id, user.id);
  if (!loaded) notFound();
  const { pass, cards } = loaded;
  const now = new Date().getTime();
  const { city, ends, phase, title, window, first } = passBasics(pass, cards, user.id, now);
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

  return (
    <>
    {preview && <PreviewNotice what="a sample meetup pass" />}
    <div className="mx-auto max-w-[1200px] px-4 py-8 md:px-6 md:py-12">
      <nav className="mb-5 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/me#passes" className="link-quiet"><T>My board</T></Link>
        <span aria-hidden> / </span>
        <span className="code">{passCode(pass)}</span>
      </nav>
      <PassView
        passId={pass.id}
        me={user.id}
        kind={pass.kind}
        title={title}
        code={passCode(pass)}
        city={city}
        place={pass.place}
        window={window}
        phase={phase}
        noShowOpen={noShowOpen}
        people={people}
        downToTwo={two}
        leaveTableId={canLeave}
        dates={bookableDates(city, new Date())}
        presetCode={typeof code === 'string' ? code.slice(0, 8) : null}
        videoCheck={process.env.NEXT_PUBLIC_VIDEO_CHECK_ENABLED === 'true'}
      />
    </div>
    </>
  );
}
