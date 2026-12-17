import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { currentUser } from '@/lib/server/clients';
import { getMembers, getMyCard } from '@/lib/board/data';
import { plural } from '@/lib/board/format';
import { MARKETS, getMarket, type CitySlug } from '@/lib/markets';
import { MemberGrid } from './MemberGrid';
import { previewFixturesOn } from '@/lib/board/previewFlag';
import { PREVIEW_VIEWER, previewMembers, previewMyCard } from '@/lib/board/previewMember';
import { PreviewNotice } from '@/components/site/SectionHeading';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Who is around', robots: { index: false, follow: false } };

type Props = { params: Promise<{ city: string }> };

export default async function MembersPage({ params }: Props) {
  const { city: slug } = await params;
  const market = getMarket(slug);
  if (!market) notFound();
  const preview = previewFixturesOn();
  const user = preview ? PREVIEW_VIEWER : await currentUser();
  if (!user) redirect(`/join?returnTo=${encodeURIComponent(`/members/${market.slug}`)}`);
  const [members, mine] = preview
    ? [previewMembers(market.slug as CitySlug, new Date()), previewMyCard(new Date())]
    : await Promise.all([getMembers(market.slug as CitySlug), getMyCard(user.id)]);

  return (
    <>
      {preview && <PreviewNotice what="sample Intro Cards" />}
      <section className="border-b border-hairline">
        <div className="mx-auto max-w-[1200px] space-y-3 px-4 py-10 md:px-6 md:py-12">
          <p className="num text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-strong">Members only | Intro Cards</p>
          <h1 className="text-[32px] font-semibold tracking-[-0.02em] md:text-[40px]">Around {market.name}</h1>
          <p className="max-w-[620px] text-[15px] leading-relaxed text-ink-soft">
            <span className="num font-semibold text-ink">{plural(members.length, 'card', 'cards')}</span> live this week. Cards stay up for seven days, then
            hide until their owner taps Still around. Say hi with an opener; if they accept, you both get a Meetup Pass to pick a
            public place.
          </p>
          {!mine && (
            <p className="surface p-3 text-sm text-ink">
              Your Intro Card is not posted yet. <Link href="/me#card" className="link">Write it on My board</Link> so people can say hi back.
            </p>
          )}
        </div>
      </section>
      <div className="border-b border-hairline bg-mist">
        <div className="mx-auto flex max-w-[1200px] gap-2 overflow-x-auto px-4 py-3 md:px-6">
          {MARKETS.map((m) => (
            <Link key={m.slug} href={`/members/${m.slug}`} className="chip" data-active={m.slug === market.slug}>{m.name}</Link>
          ))}
        </div>
      </div>
      <section className="mx-auto max-w-[1200px] px-4 py-10 md:px-6">
        {members.length === 0 ? (
          <div className="surface p-6 text-sm text-ink-soft">
            No live cards in {market.name} right now. Post a meetup instead: people join meetups before they post cards.
            <div className="mt-3"><Link href="/meetups/new" className="btn-primary">+ Post a meetup</Link></div>
          </div>
        ) : (
          <MemberGrid members={members} me={user.id} />
        )}
      </section>
    </>
  );
}
