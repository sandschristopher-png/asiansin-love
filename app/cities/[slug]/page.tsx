import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MeetupCard } from '@/components/board/MeetupCard';
import { EmptyBoardPanel } from '@/components/board/EmptyBoard';
import { UnderlineTabs } from '@/components/site/UnderlineTabs';
import { ShareBoardButton } from '@/components/board/ShareBoardButton';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { getBoard, getCounts } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MEETUP_LIST } from '@/lib/board/grid';
import { plural } from '@/lib/board/format';
import { currentUser } from '@/lib/server/clients';
import { CITY_SLUGS, getMarket, TIME_SLOTS, isTimeSlot, type CitySlug } from '@/lib/markets';
import { cityBoardJsonLd } from '@/lib/seo/boardSchema';
import { pageMeta } from '@/lib/seo/pageMeta';
import { ThailandSafety } from '@/components/safety/ThailandSafety';

export const dynamic = 'force-dynamic';

/** Below this, "1 person around" reads as an empty room, so the heading leaves the number out. */
const MIN_AROUND = 5;

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ slot?: string }> };

export function generateStaticParams() {
  return CITY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const m = getMarket(slug);
  if (!m) return {};
  const title = `${m.name} meetups and small group hangouts`;
  const description = m.shareDescription ?? `Free public meetups in ${m.name}: coffee, walks, movies, and lunch around ${m.hubs.join(', ')}. Open to locals, newcomers, and travelers. 18+.`;
  const keywords = [
    `${m.name} meetups`,
    `${m.name} hangouts`,
    `make friends in ${m.name}`,
    `things to do in ${m.name}`,
    ...m.hubs.map((h) => `${h} ${m.name} meetups`),
    ...(m.slug === 'manila' ? ['Manila meetups', 'Makati hangouts', 'BGC meetups', 'Pasay meetups'] : []),
  ];
  return { ...pageMeta({ title, description, path: `/cities/${m.slug}`, city: m.slug }), keywords };
}

export default async function CityBoardPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const market = getMarket(slug);
  if (!market) notFound();
  const city = market.slug as CitySlug;
  const { slot: rawSlot } = await searchParams;
  const slot = rawSlot && isTimeSlot(rawSlot) ? rawSlot : null;

  const [all, counts, user] = await Promise.all([getBoard(city), getCounts(city), currentUser()]);
  const tables = all.filter((t) => !slot || t.time_slot === slot);

  const filterHref = (s: string | null) => {
    const q = new URLSearchParams();
    if (s) q.set('slot', s);
    const qs = q.toString();
    return `/cities/${city}${qs ? `?${qs}` : ''}`;
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: cityBoardJsonLd(market, tables) }} />
      {previewFixturesOn() && <PreviewNotice />}
      <section className="mx-auto max-w-[1160px] px-5 py-12 sm:px-8 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[620px] space-y-2">
            <h1 className="display text-[30px] font-bold text-ink md:text-[40px]">Open meetups in {market.name}</h1>
            <p className="text-[14px] leading-relaxed text-muted">{market.blurb}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* An empty board shows its own "Post the first meetup", so this one steps aside: one Post button per view. */}
            {all.length > 0 && <Link href="/meetups/new" className="btn-primary">Post a meetup</Link>}
            <ShareBoardButton city={city} cityName={market.name} />
          </div>
        </div>

        <UnderlineTabs
          className="mt-5"
          ariaLabel="Time of day"
          active={slot ?? 'any'}
          items={[{ key: 'any', label: 'Any time', href: filterHref(null) }, ...TIME_SLOTS.map((t) => ({ key: t.key, label: t.label, href: filterHref(t.key) }))]}
        />

        <div className="pt-6">
          {tables.length === 0 ? (
            <EmptyBoardPanel key={slot ?? 'any'} cityName={market.name} ideas={market.ideas} clearHref={all.length > 0 ? `/cities/${city}` : null} />
          ) : (
            <ul key={slot ?? 'any'} className={MEETUP_LIST}>
              {tables.map((t) => (
                <MeetupCard key={t.id} meetup={t} />
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* People around and where meetups happen: two flat columns, no boxes. */}
      <section className="band-soft">
        <div className="mx-auto grid max-w-[1160px] gap-10 px-5 py-12 sm:px-8 md:grid-cols-2 md:py-16">
          <div className="space-y-3">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">
              {counts.people_around >= MIN_AROUND ? <><span className="num">{plural(counts.people_around, 'person', 'people')}</span> around {market.name}</> : `Who is around ${market.name}`}
            </h2>
            <p className="text-[14px] leading-relaxed text-muted">
              Intro cards are short member profiles (name, district, languages, and a line about them). Only signed-in members
              can see them. Each card stays up for seven days, and its owner can tap Still around on My board to keep it up for
              seven more.
            </p>
            {user ? (
              <Link href={`/members/${city}`} className="btn-secondary">See who is around</Link>
            ) : (
              <Link href={`/join?returnTo=${encodeURIComponent(`/members/${city}`)}`} className="btn-secondary">Join to see who is around</Link>
            )}
          </div>
          <div className="space-y-3">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">Where meetups happen</h2>
            <p className="text-[14px] leading-relaxed text-muted">
              Public cafes, parks, malls, and coworking spaces with other people around, in {market.hubs.join(', ')}, and nearby.
              Private homes, condos, and hotel rooms are never allowed.
            </p>
            {market.areas && (
              <dl className="space-y-2 pt-1 text-[14px] leading-relaxed text-muted">
                {market.areas.map((x) => (
                  <div key={x.district}>
                    <dt className="font-semibold text-ink">{x.district}</dt>
                    <dd>{x.stations}. Try {x.landmarks}.</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
        {market.country === 'Thailand' && (
          <div className="mx-auto max-w-[1160px] px-5 pb-12 sm:px-8 md:pb-16">
            <div className="max-w-[560px]"><ThailandSafety /></div>
          </div>
        )}
      </section>
    </>
  );
}
