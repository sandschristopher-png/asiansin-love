import { T } from '@/components/i18n/T';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AroundLink } from '@/components/board/AroundLink';
import { CityBoard, CityBoardView } from '@/components/board/CityBoard';
import { ShareBoardButton } from '@/components/board/ShareBoardButton';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { getBoard, getCounts } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { CITY_SLUGS, getMarket, type CitySlug } from '@/lib/markets';
import { cityBoardJsonLd } from '@/lib/seo/boardSchema';
import { pageMeta } from '@/lib/seo/pageMeta';
import { CitySafetyRow } from '@/components/safety/EmergencyHelp';

/** One saved copy for everyone, remade when the board changes and at most every 20 seconds while people visit. */
export const revalidate = 20;
/** Anything but the launch cities is a real 404. */
export const dynamicParams = false;

/** Below this, "1 person around" reads as an empty room, so the heading leaves the number out. */
const MIN_AROUND = 5;

type Props = { params: Promise<{ slug: string }> };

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

export default async function CityBoardPage({ params }: Props) {
  const { slug } = await params;
  const market = getMarket(slug);
  if (!market) notFound();
  const city = market.slug as CitySlug;

  const [all, counts] = await Promise.all([getBoard(city), getCounts(city)]);
  const board = { city, cityName: market.name, ideas: market.ideas, meetups: all };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: cityBoardJsonLd(market, all) }} />
      {previewFixturesOn() && <PreviewNotice />}
      <section className="mx-auto max-w-[1160px] px-5 py-12 sm:px-8 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[620px] space-y-2">
            <h1 className="display text-[30px] font-bold text-ink md:text-[40px]"><T tr={{ city: market.name }}>{'Open meetups in {city}'}</T></h1>
            <p className="text-[14px] leading-relaxed text-muted"><T>{market.blurb}</T></p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* An empty board shows its own "Post the first meetup", so this one steps aside: one Post button per view. */}
            {all.length > 0 && <Link href="/meetups/new" className="btn-primary"><T>Post a meetup</T></Link>}
            <ShareBoardButton city={city} cityName={market.name} />
          </div>
        </div>

        {/* The saved page carries the full board; ?slot= is applied in the browser. */}
        <Suspense fallback={<div className="filter-pending"><CityBoardView {...board} slot={null} /></div>}>
          <CityBoard {...board} />
        </Suspense>
      </section>

      {/* People around and where meetups happen: two flat columns, no boxes. */}
      <section className="band-soft">
        <div className="mx-auto grid max-w-[1160px] gap-10 px-5 pt-12 pb-10 sm:px-8 md:grid-cols-2 md:pt-16">
          <div className="space-y-3">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">
              {counts.people_around >= MIN_AROUND ? (
                <T tr={{ city: market.name }} vars={{ n: counts.people_around }} slots={{ num: { className: 'num' } }}>{'<num>{n} people</num> around {city}'}</T>
              ) : (
                <T tr={{ city: market.name }}>{'Who is around {city}'}</T>
              )}
            </h2>
            <p className="text-[14px] leading-relaxed text-muted">
              <T>Intro cards are short member profiles (name, district, languages, and a line about them). Only signed-in members
              can see them. Each card stays up for seven days, and its owner can tap Still around on My board to keep it up for
              seven more.</T>
            </p>
            <div className="pt-1">
              <AroundLink city={city} />
            </div>
          </div>
          <div className="space-y-3">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-ink"><T>Where meetups happen</T></h2>
            <p className="text-[14px] leading-relaxed text-muted">
              <T tr={{ hubs: market.hubs }}>
                {'Public cafes, parks, malls, and coworking spaces with other people around, in {hubs}, and nearby. Private homes, condos, and hotel rooms are never allowed.'}
              </T>
            </p>
            {market.areas && (
              <dl className="space-y-2 pt-1 text-[14px] leading-relaxed text-muted">
                {market.areas.map((x) => (
                  <div key={x.district}>
                    <dt className="font-semibold text-ink"><T>{x.district}</T></dt>
                    <dd><T tr={{ stations: x.stations, landmarks: x.landmarks }}>{'{stations}. Try {landmarks}.'}</T></dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <CitySafetyRow city={market.name} country={market.country} />
        </div>
      </section>
    </>
  );
}
