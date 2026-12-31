import { T } from '@/components/i18n/T';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { HomeHero } from '@/components/home/HomeHero';
import { CityPills } from '@/components/home/CityPills';
import { HomeCityBoard, HomeCityProvider } from '@/components/home/HomeCity';
import { MeetupCard } from '@/components/board/MeetupCard';
import { EmptyBoardPanel } from '@/components/board/EmptyBoard';
import { CitySnapshot } from '@/components/home/CitySnapshot';
import { Reveal } from '@/components/motion/Reveal';
import { CityLoungeCard } from '@/components/board/CityLoungeCard';
import { getAllCounts, getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MEETUP_LIST, balancedCount } from '@/lib/board/grid';
import { HERO_CITIES, type HeroCityKey } from '@/lib/cityHero';
import { MARKETS } from '@/lib/markets';
import type { BoardTable } from '@/lib/board/types';

/** One saved copy for everyone, remade when the board changes and at most every 20 seconds while people visit. */
export const revalidate = 20;
/** Title and share tags come from the layout; the homepage only adds its own address. */
export const metadata: Metadata = { alternates: { canonical: 'https://meetin.asia' } };

/** One container and one band rhythm for every homepage section below the hero: short, so the page scrolls quickly. */
const WRAP = 'mx-auto max-w-[1160px] px-5 sm:px-8';
const BAND = 'py-9 lg:py-11';
const H2 = 'text-[30px] font-bold leading-[1.15] tracking-[-0.025em] text-ink md:text-[38px]';
const BODY = 'text-[16px] font-normal leading-[1.6] text-muted';
/** On desktop the photos below the hero stop at about 420px tall, so the hero stays the largest photo on the page. */
/** One two-column split for every editorial band and the empty board: equal columns, a 64px desktop gutter. */
const SPLIT = 'grid items-center gap-10 lg:grid-cols-2 lg:gap-16';
const FEATURE = 'photo-ring photo-feature photo-soft overflow-hidden';

/** How it works: three steps stacked down the column with open space between them. No counters or rules. */
const STEPS = [
  { title: 'Post a meetup', body: 'Pick a public spot, a date, and how many seats are open.' },
  { title: 'Ask for a seat', body: "See something fun? Send a quick request. Once the host says yes, you're in. We never share contact details. Swap them once you meet, if you both want to." },
  { title: 'Show up', body: 'Say hi and enjoy the hangout.' },
];

export default async function Home() {
  // Each city's board is rendered here, so the city tabs switch at once: a short list to show, and the full one for the search.
  const [boards, counts] = await Promise.all([Promise.all(HERO_CITIES.map((c) => getBoard(c.key, 120))), getAllCounts()]);
  const emptyCities = HERO_CITIES.filter((_, i) => boards[i].length === 0).map((c) => c.key);
  const meetups = Object.fromEntries(HERO_CITIES.map((c, i) => [c.key, boards[i]])) as Record<HeroCityKey, BoardTable[]>;
  const panels = Object.fromEntries(
    HERO_CITIES.map((c, i) => {
      const list = boards[i].slice(0, balancedCount(boards[i].length));
      const market = MARKETS.find((m) => m.slug === c.key)!;
      return [
        c.key,
        list.length === 0 ? (
          <div className={SPLIT}>
            <EmptyBoardPanel citySlug={c.key} cityName={c.label} tight />
            <CitySnapshot market={market} />
          </div>
        ) : (
          <ul className={MEETUP_LIST}>
            {list.map((t) => (
              <MeetupCard key={t.id} meetup={t} showCity={false} />
            ))}
          </ul>
        ),
      ];
    }),
  ) as Record<HeroCityKey, React.ReactNode>;

  return (
    <div className="overflow-x-clip">
      {previewFixturesOn() && <PreviewNotice />}

      <HomeHero />

      {/* Paper and soft green bands alternate below the hero with no rules between them; the closing section and footer share the band. */}
      {/* 2. This week's board (soft band): cities and live meetups first, right under the hero. */}
      <HomeCityProvider>
        <section className={`band-soft ${BAND}`}>
          <Reveal className={WRAP}>
            <CityPills />
            <div className="mt-6 md:mt-8">
              <HomeCityBoard panels={panels} meetups={meetups} emptyCities={emptyCities} />
            </div>
          </Reveal>
        </section>
      </HomeCityProvider>

      {/* 3. How it works (paper): the uncropped rooftop group photo (4:3), three steps beside it.
          Desktop rows alternate photo sides (hero right, then left, right, left); on phones every row is photo first. */}
      <section className={`band-ground ${BAND}`}>
        <div className={`${WRAP} ${SPLIT}`}>
          <Reveal variant="media" className={`relative w-full max-w-[520px] lg:max-w-[480px] lg:justify-self-end soft-steps ${FEATURE}`}>
            <Image
              src="/images/hero/rooftop-four.webp"
              alt="Camille and three friends taking a selfie at a rooftop cafe at night, city lights behind them"
              width={1152}
              height={864}
              sizes="(min-width: 1024px) 480px, (min-width: 640px) 520px, 100vw"
              className="block h-auto w-full"
              quality={80}
              draggable={false}
              data-protect-photo
            />
            <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />
          </Reveal>
          <div className="min-w-0 max-w-[480px] lg:justify-self-start">
            <Reveal delay={0.05}>
              <h2 className={H2}><T>How it works</T></h2>
            </Reveal>
            <div className="mt-6 space-y-6">
              {STEPS.map((s, i) => (
                <Reveal key={s.title} delay={0.08 + i * 0.06} className="space-y-1.5">
                  <h3 className="text-[19px] font-semibold leading-[1.25] tracking-[-0.015em] text-ink"><T>{s.title}</T></h3>
                  <p className="text-[15px] font-normal leading-[1.6] text-muted"><T>{s.body}</T></p>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.28}>
              <p className="mt-6 text-[14px] font-normal leading-[1.6] text-muted">
                <T>Public places only. Hosts approve every seat. No open DMs, and a 60 second code to check in instead of GPS.</T>
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. Meet up for a movie (soft band): the cinema photo, uncropped at 4:3 in a 12px frame, to the right of the copy. */}
      <section className={`band-soft ${BAND}`}>
        <div className={`${WRAP} ${SPLIT}`}>
          <Reveal variant="media" className={`relative w-full max-w-[520px] lg:max-w-[480px] lg:order-last lg:justify-self-start soft-cinema ${FEATURE}`}>
            <Image
              src="/images/camille/movie-night.webp"
              alt="Two friends smiling together in a movie theater before a screening, with popcorn and water"
              width={1152}
              height={864}
              sizes="(min-width: 1024px) 480px, (min-width: 640px) 520px, 100vw"
              className="block h-auto w-full"
              quality={80}
              draggable={false}
              data-protect-photo
            />
            <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />
          </Reveal>
          <Reveal delay={0.08} className="min-w-0 max-w-[44ch] space-y-4 lg:justify-self-end">
            <h2 className={H2}><T>Meet up for a movie</T></h2>
            <p className={BODY}>
              <T>Pick a Friday screening or a weekend matinee, open a couple of seats, and
              turn a solo movie night into a relaxed hangout.</T>
            </p>
          </Reveal>
        </div>
      </section>

      {/* 5. New faces, easy company (paper): Camille with two friends at a restaurant table, uncropped 4:3 (her watch is on her left wrist, as in every photo), to the left of the copy. */}
      <section className={`band-ground ${BAND}`}>
        <div className={`${WRAP} ${SPLIT}`}>
          <Reveal variant="media" className={`relative w-full max-w-[520px] lg:max-w-[480px] lg:justify-self-end soft-mat ${FEATURE}`}>
            <Image
              src="/images/hero/table-friends.webp"
              alt="Camille and two friends smiling at a restaurant table with pizza, steak and salad"
              width={2000}
              height={1500}
              sizes="(min-width: 1024px) 480px, (min-width: 640px) 520px, 100vw"
              className="block h-auto w-full"
              quality={80}
              draggable={false}
              data-protect-photo
            />
            <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />
          </Reveal>
          <Reveal delay={0.08} className="min-w-0 max-w-[460px] lg:justify-self-start">
            <h2 className={H2}><T>New faces, easy company</T></h2>
            <p className={`mt-4 max-w-[46ch] ${BODY}`}>
              <T>You don&apos;t need to know anyone. Hosts choose the group size and who joins, with a ladies only option whenever you prefer.</T>
            </p>
          </Reveal>
        </div>
      </section>

      {/* 6. City boards (paper): four open columns in a fixed order, each settling in 70ms after the last. */}
      <section className={`band-ground ${BAND}`}>
        <div className={WRAP}>
          <Reveal>
            <div className="mb-6 max-w-[640px] space-y-2">
              <h2 className={H2}><T>Pick a city board</T></h2>
              <p className="text-[15px] leading-relaxed text-ink-soft"><T>{"See what's coming up near you."}</T></p>
            </div>
          </Reveal>
          <div className="grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-5">
            {MARKETS.map((m, i) => (
              <Reveal key={m.slug} variant="media" delay={i * 0.07}>
                <CityLoungeCard market={m} counts={counts[m.slug]} soft />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Closing section: the soft band, headline and line on the left, one mint button on the right from sm. The footer continues it. */}
      <section className="band-soft pt-12 pb-6 lg:pt-16 lg:pb-8">
        <Reveal className={`${WRAP} flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between`}>
          <div className="min-w-0">
            <h2 className="max-w-[680px] text-[32px] font-bold leading-[1.15] tracking-[-0.025em] text-ink md:text-[44px]"><T>Find your next meetup</T></h2>
            <p className="mt-3 max-w-[46ch] text-[16px] font-normal leading-[1.6] text-muted">
              <T>Free to join.</T>
            </p>
          </div>
          <Link href="/meetups" className="btn-primary shrink-0 self-start sm:self-auto"><T>Browse open meetups</T></Link>
        </Reveal>
      </section>
    </div>
  );
}