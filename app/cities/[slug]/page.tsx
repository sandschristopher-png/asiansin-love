import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Lock, MapPin } from 'lucide-react';
import { BoardCounts } from '@/components/board/BoardCounts';
import { TableCard } from '@/components/board/TableCard';
import { OpenSlotCard } from '@/components/board/EmptyBoard';
import { ShareBoardButton } from '@/components/board/ShareBoardButton';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { getBoard, getCounts, getSpots } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { plural } from '@/lib/board/format';
import { currentUser } from '@/lib/server/clients';
import { CITY_SLUGS, getMarket, TIME_SLOTS, isTimeSlot, type CitySlug, spotKindLabel } from '@/lib/markets';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ district?: string; slot?: string }> };

export function generateStaticParams() {
  return CITY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const m = getMarket(slug);
  if (!m) return {};
  const url = `https://meetin.asia/cities/${m.slug}`;
  const title = `${m.name} board: coffee meetups and small-group hangouts`;
  const description = `This week's open tables in ${m.name}: public cafes, parks and restaurants, small groups, daytime plans. Boards reset every week.`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: [{ url: `/board/${m.slug}/image`, width: 1080, height: 1350, alt: `${m.name} board this week` }] },
    twitter: { card: 'summary_large_image', title, description, images: [`/board/${m.slug}/image`] },
  };
}

export default async function CityBoardPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const market = getMarket(slug);
  if (!market) notFound();
  const city = market.slug as CitySlug;
  const { district: rawDistrict, slot: rawSlot } = await searchParams;
  const district = rawDistrict && market.districts.includes(rawDistrict) ? rawDistrict : null;
  const slot = rawSlot && isTimeSlot(rawSlot) ? rawSlot : null;

  const now = new Date();
  const [all, counts, spots, user] = await Promise.all([getBoard(city), getCounts(city), getSpots(city), currentUser()]);
  const tables = all.filter((t) => (!district || t.district === district) && (!slot || t.time_slot === slot));
  const small = all.length < 4;

  const filterHref = (d: string | null, s: string | null) => {
    const q = new URLSearchParams();
    if (d) q.set('district', d);
    if (s) q.set('slot', s);
    const qs = q.toString();
    return `/cities/${city}${qs ? `?${qs}` : ''}`;
  };

  return (
    <>
      {previewFixturesOn() && <PreviewNotice />}
      <section className="border-b border-hairline">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-10 md:flex-row md:items-end md:justify-between md:px-6 md:py-12">
          <div className="space-y-3">
            <p className="mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-strong">{market.country} | city board</p>
            <h1 className="text-[34px] font-bold leading-tight tracking-[-0.03em] md:text-[44px]">{market.name}</h1>
            <BoardCounts counts={counts} />
            <p className="max-w-[560px] text-[15px] leading-relaxed text-ink-soft">{market.blurb} Tables leave the board when their slot ends; the board resets every week.</p>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <Link href="/tables/new" className="btn-primary">+ Open a table</Link>
            <ShareBoardButton city={city} cityName={market.name} />
          </div>
        </div>
      </section>

      {/* Filter strip */}
      <div className="border-b border-hairline bg-mist">
        <div className="mx-auto flex max-w-[1200px] gap-2 overflow-x-auto px-4 py-3 md:flex-wrap md:px-6" role="navigation" aria-label="Filter tables">
          <Link href={filterHref(null, slot)} className="chip" data-active={!district}>All districts</Link>
          {market.districts.map((d) => (
            <Link key={d} href={filterHref(d, slot)} className="chip" data-active={district === d}>
              {d}
            </Link>
          ))}
          <span className="mx-1 hidden w-px self-stretch bg-hairline-strong md:block" aria-hidden />
          {TIME_SLOTS.map((s) => (
            <Link key={s.key} href={filterHref(district, slot === s.key ? null : s.key)} className="chip" data-active={slot === s.key}>
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-[1200px] px-4 py-12 md:px-6 md:py-16">
        {small && (
          <p className="mb-5 text-sm text-ink-soft">
            {all.length === 0
              ? `The ${market.name} board is quiet this week. Quiet boards are where the best small tables start.`
              : `A small board this week: ${plural(all.length, 'table', 'tables')}, every seat worth taking.`}
          </p>
        )}
        <div key={`${district ?? 'all'}-${slot ?? 'any'}`} className="motion-stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((t) => (
            <TableCard key={t.id} table={t} now={now} />
          ))}
          {(small || tables.length === 0) && <OpenSlotCard cityName={market.name} first={all.length === 0} />}
        </div>
        {tables.length === 0 && all.length > 0 && (
          <p className="mt-5 text-sm text-ink-soft">
            No tables fit these filters. <Link href={`/cities/${city}`} className="link">Show all tables</Link>
          </p>
        )}
        {counts.tables_wrapped > 0 && (
          <p className="mono mt-8 text-[13px] text-muted">Wrapped in the last 7 days: {plural(counts.tables_wrapped, 'table', 'tables')}</p>
        )}
      </section>

      {/* People around */}
      <section className="border-t border-hairline bg-mist">
        <div className="mx-auto grid max-w-[1200px] gap-6 px-4 py-10 md:grid-cols-2 md:px-6 md:py-12">
          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              {!user && <Lock aria-hidden className="h-4 w-4 text-accent" />}
              <span className="mono">{plural(counts.people_around, 'person', 'people')}</span> around {market.name}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Intro Cards (name, district, languages and a short intro) are visible to signed-in members only, and each card
              stays up for seven days.
            </p>
            <div className="mt-4">
              {user ? (
                <Link href={`/members/${city}`} className="btn-secondary">See who is around</Link>
              ) : (
                <Link href={`/join?returnTo=${encodeURIComponent(`/members/${city}`)}`} className="btn-secondary">Join to see who is around</Link>
              )}
            </div>
          </div>
          <div className="card p-6">
            <h2 className="text-xl font-semibold">Public spots in {market.name}</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {spots.slice(0, 8).map((s) => (
                <li key={s.id}>
                  <Link href={`/map?spot=${s.slug}`} className="flex items-start gap-2 rounded-[6px] p-1.5 text-sm hover:bg-mist">
                    <MapPin aria-hidden className="mt-0.5 h-4 w-4 flex-none text-accent" />
                    <span>
                      <span className="block font-medium text-ink">{s.name}</span>
                      <span className="block text-xs text-muted">{s.district} | {spotKindLabel(s.kind)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={`/map?city=${city}`} className="link mt-3 inline-block text-sm">Open the Spot Map</Link>
          </div>
        </div>
      </section>
    </>
  );
}
