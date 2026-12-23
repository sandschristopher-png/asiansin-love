import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo/pageMeta';
import Link from 'next/link';
import { MeetupCard } from '@/components/board/MeetupCard';
import { EmptyBoardPanel } from '@/components/board/EmptyBoard';
import { PlanSelect } from '@/components/board/PlanSelect';
import { ShareBoardButton } from '@/components/board/ShareBoardButton';
import { UnderlineTabs } from '@/components/site/UnderlineTabs';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MEETUP_LIST } from '@/lib/board/grid';
import { plural } from '@/lib/board/format';
import { MARKETS, TIME_SLOTS, isCitySlug, isTimeSlot } from '@/lib/markets';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMeta({
  title: "This week's meetups",
  description: 'Open public meetups in Metro Manila, Cebu City, Phnom Penh, and Bangkok. Coffee, walks, movies, and lunch in small groups of up to 6. Free to join, 18+.',
  path: '/meetups',
});

type Props = { searchParams: Promise<{ city?: string; slot?: string }> };

export default async function MeetupsPage({ searchParams }: Props) {
  const { city: rawCity, slot: rawSlot } = await searchParams;
  const city = isCitySlug(rawCity) ? rawCity : null;
  const slot = isTimeSlot(rawSlot) ? rawSlot : null;
  const all = await getBoard(city, 120);
  const meetups = slot ? all.filter((t) => t.time_slot === slot) : all;
  const href = (c: string | null, sl: string | null) => {
    const q = new URLSearchParams();
    if (c) q.set('city', c);
    if (sl) q.set('slot', sl);
    const s = q.toString();
    return `/meetups${s ? `?${s}` : ''}`;
  };
  const cityLabel = city ? MARKETS.find((m) => m.slug === city)?.name : null;

  return (
    <>
      {previewFixturesOn() && <PreviewNotice />}
      <section className="mx-auto max-w-[1160px] px-5 py-12 sm:px-8 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="display text-[30px] font-bold text-ink md:text-[40px]">
              Open meetups{cityLabel ? ` in ${cityLabel}` : ''}
            </h1>
            <p className="num text-[14px] text-muted">
              {all.length > 0 ? `${plural(all.length, 'meetup', 'meetups')} with open seats.` : 'Meetups can be posted up to two weeks ahead.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {/* An empty board shows its own "Post the first meetup", so this one steps aside: one Post button per view. */}
            {all.length > 0 && <Link href="/meetups/new" className="btn-primary">Post a meetup</Link>}
            <ShareBoardButton city={city} cityName={cityLabel ?? null} label="Share board" />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <UnderlineTabs
            className="min-w-0"
            ariaLabel="City"
            active={city ?? 'all'}
            items={[{ key: 'all', label: 'All cities', href: href(null, slot) }, ...MARKETS.map((m) => ({ key: m.slug, label: m.name, href: href(m.slug, slot) }))]}
          />
          <PlanSelect
            label="Time"
            value={slot ?? 'any'}
            options={[{ value: 'any', label: 'Any time', href: href(city, null) }, ...TIME_SLOTS.map((t) => ({ value: t.key, label: t.label, href: href(city, t.key) }))]}
          />
        </div>

        <div key={`${city ?? 'all'}-${slot ?? 'any'}`} className="motion-fade pt-6">
          {meetups.length === 0 ? (
            <EmptyBoardPanel cityName={cityLabel ?? null} clearHref={all.length > 0 ? href(city, null) : null} />
          ) : (
            <ul className={MEETUP_LIST}>
              {meetups.map((t) => (
                <MeetupCard key={t.id} meetup={t} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
