import { T } from '@/components/i18n/T';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { currentUser } from '@/lib/server/clients';
import { getMembers, getMyCard } from '@/lib/board/data';
import { getMarket, type CitySlug } from '@/lib/markets';
import { CityTabs } from '@/components/board/CityTabs';
import { EmptyPanel } from '@/components/board/EmptyBoard';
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
      {preview && <PreviewNotice what="sample intro cards" />}
      <section className="mx-auto max-w-[1160px] px-5 py-12 sm:px-8 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[620px] space-y-2">
            <h1 className="display text-[30px] font-bold text-ink md:text-[40px]"><T tr={{ city: market.name }}>{'Around {city}'}</T></h1>
            <p className="text-[14px] leading-relaxed text-muted">
              {members.length > 0 && <><T vars={{ n: members.length }} slots={{ num: { className: 'num font-semibold text-ink' } }}>{members.length === 1 ? '<num>{n} card</num> live this week.' : '<num>{n} cards</num> live this week.'}</T> </>}
              <T>
                Members&apos; cards stay up for seven days, then hide until they tap Still around. Say hi with an opener; if they
                accept, you both get a meetup pass to pick a public place.
              </T>
            </p>
          </div>
          {/* Same rule as the city boards: the empty state has its own Post button, so this one steps aside. */}
          {members.length > 0 && <Link href="/meetups/new" className="btn-primary"><T>Post a meetup</T></Link>}
        </div>

        <CityTabs active={market.slug as CitySlug} />

        {!mine && (
          <p className="surface mt-5 p-4 text-sm text-ink">
            <T slots={{ card: { href: '/me#card', className: 'link' } }}>{'Your intro card is not posted yet. <card>Write it on My board</card> so people can say hi back.'}</T>
          </p>
        )}

        <div className="pt-6">
          {members.length === 0 ? (
            <EmptyPanel
              title={<T tr={{ city: market.name }}>{'No cards in {city} just yet.'}</T>}
              lines={['People often join a meetup before they post a card. Pick a public place and a day, and start one.']}
              cta={{ href: '/meetups/new', label: 'Post a meetup' }}
            />
          ) : (
            <MemberGrid members={members} me={user.id} />
          )}
        </div>
      </section>
    </>
  );
}
