import type { Metadata } from 'next';
import Link from 'next/link';
import { MeetupCard } from '@/components/board/MeetupCard';
import { EmptyBoardPanel } from '@/components/board/EmptyBoard';
import { PlanSelect } from '@/components/board/PlanSelect';
import { UnderlineTabs } from '@/components/site/UnderlineTabs';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MEETUP_LIST } from '@/lib/board/grid';
import { plural } from '@/lib/board/format';
import { CHIPS, MARKETS, isChip, isCitySlug } from '@/lib/markets';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "This week's meetups",
  description: 'Coffee meetups and small-group hangouts open this week in Manila, Cebu City and Phnom Penh. Public places, daytime and early evening slots, 2 to 6 seats.',
  alternates: { canonical: 'https://meetin.asia/meetups' },
};

type Props = { searchParams: Promise<{ city?: string; intent?: string }> };

export default async function MeetupsPage({ searchParams }: Props) {
  const { city: rawCity, intent: rawIntent } = await searchParams;
  const city = isCitySlug(rawCity) ? rawCity : null;
  const intent = isChip(rawIntent) ? rawIntent : null;
  const all = await getBoard(city, 120);
  const meetups = intent ? all.filter((t) => t.intent_tag === intent) : all;
  const href = (c: string | null, i: string | null) => {
    const q = new URLSearchParams();
    if (c) q.set('city', c);
    if (i) q.set('intent', i);
    const s = q.toString();
    return `/meetups${s ? `?${s}` : ''}`;
  };
  const cityLabel = city ? MARKETS.find((m) => m.slug === city)?.name : null;

  return (
    <>
      {previewFixturesOn() && <PreviewNotice />}
      <section className="mx-auto max-w-[1120px] px-4 py-12 sm:px-6 md:py-16 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="display text-[30px] font-bold text-ink md:text-[40px]">
              Open meetups{cityLabel ? ` in ${cityLabel}` : ' this week'}
            </h1>
            <p className="num text-[14px] text-muted">
              {all.length > 0 ? `${plural(all.length, 'meetup', 'meetups')} with open seats.` : 'Meetups can be posted up to two weeks ahead.'}
            </p>
          </div>
          {/* An empty board shows its own "+ Post the first meetup", so this one steps aside: one Post button per view. */}
          {all.length > 0 && <Link href="/meetups/new" className="btn-primary">+ Post a meetup</Link>}
        </div>

        <div className="mt-5 flex items-end gap-4 border-b border-hairline">
          <UnderlineTabs
            className="min-w-0 flex-1 border-b-0"
            ariaLabel="City"
            active={city ?? 'all'}
            items={[{ key: 'all', label: 'All cities', href: href(null, intent) }, ...MARKETS.map((m) => ({ key: m.slug, label: m.name, href: href(m.slug, intent) }))]}
          />
          <PlanSelect
            value={intent ?? 'any'}
            options={[{ value: 'any', label: 'Any plan', href: href(city, null) }, ...CHIPS.map((c) => ({ value: c.key, label: c.label, href: href(city, c.key) }))]}
          />
        </div>

        <div className="pt-6">
          {meetups.length === 0 ? (
            <EmptyBoardPanel key={`${city ?? 'all'}-${intent ?? 'any'}`} cityName={cityLabel ?? null} clearHref={all.length > 0 ? href(city, null) : null} />
          ) : (
            <ul key={`${city ?? 'all'}-${intent ?? 'any'}`} className={MEETUP_LIST}>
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
