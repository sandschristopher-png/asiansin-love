import Image from 'next/image';
import Link from 'next/link';
import { PreviewNotice, SectionHeading } from '@/components/site/SectionHeading';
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

export const dynamic = 'force-dynamic';

/** One container and one band rhythm for every homepage section below the hero: short, so the page scrolls quickly. */
const WRAP = 'mx-auto max-w-[1160px] px-5 sm:px-8';
const BAND = 'py-9 lg:py-11';
const H2 = 'text-[30px] font-bold leading-[1.15] tracking-[-0.025em] text-ink md:text-[38px]';
const BODY = 'text-[16px] font-normal leading-[1.6] text-muted';
/** One two-column split for every editorial band and the empty board: equal columns, a 64px desktop gutter. */
const SPLIT = 'grid items-center gap-10 lg:grid-cols-2 lg:gap-16';
/** Feature photos: 12px corners, a hairline inner ring and a soft two-layer ink lift (the hero and city photos stay flat). */
const FEATURE = 'photo-ring overflow-hidden rounded-[12px] shadow-[0_2px_6px_rgba(13,27,30,0.06),0_18px_36px_-12px_rgba(13,27,30,0.20)]';

/** How it works: three steps stacked down the column with open space between them. No counters or rules. */
const STEPS = [
  { title: 'Post a plan', body: 'Pick a public spot, a day coming up, and how many seats are open.' },
  { title: 'Ask for a seat', body: 'See something fun? Send a quick request. The host says yes, and contact details stay private until you meet.' },
  { title: 'Meet in public', body: 'Show up, say hi, and enjoy the hangout. Old plans clear out on their own once they pass.' },
];

/** Plain formats under "Two people, or a small group": one quiet line split by middle dots, no chips or icons. */
const FORMATS = ['Lunch or coworking', 'Friday movie', 'Park walk'];
const FORMAT_LINE = FORMATS.join(' · ');

export default async function Home() {
  // Each city's board is rendered here, so the city tabs switch at once. Trimmed to a short list.
  const [boards, counts] = await Promise.all([Promise.all(HERO_CITIES.map((c) => getBoard(c.key, 6))), getAllCounts()]);
  const emptyCities = HERO_CITIES.filter((_, i) => boards[i].length === 0).map((c) => c.key);
  const panels = Object.fromEntries(
    HERO_CITIES.map((c, i) => {
      const list = boards[i].slice(0, balancedCount(boards[i].length));
      const market = MARKETS.find((m) => m.slug === c.key)!;
      return [
        c.key,
        list.length === 0 ? (
          <div className={SPLIT}>
            <EmptyBoardPanel cityName={c.label} tight />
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

      {/* 1. Hero (white): Camille in the denim jacket, uncropped in a wide 10px frame. Never animated in. */}
      <HomeHero />

      {/* Flat bands alternate below the hero, with no rules between them: cream, white, cream, white, cream, ink. */}
      {/* 2. This week's board (cream): cities and live meetups first, right under the hero. */}
      <HomeCityProvider>
        <section className={`band-wash mt-9 lg:mt-11 ${BAND}`}>
          <Reveal className={WRAP}>
            <CityPills />
            <div className="mt-6 md:mt-8">
              <HomeCityBoard panels={panels} emptyCities={emptyCities} />
            </div>
          </Reveal>
        </section>
      </HomeCityProvider>

      {/* 3. How it works (white): Camille on the grass in a square 12px frame, three staggered steps beside her. */}
      <section className={`band-ground ${BAND}`}>
        <div className={`${WRAP} ${SPLIT}`}>
          <Reveal variant="media" className={`relative order-2 aspect-square w-full max-w-[440px] lg:order-none lg:justify-self-end ${FEATURE}`}>
            <Image
              src="/images/hero/park-solo.webp"
              alt="Camille, our editorial host, sitting cross-legged on the grass in a city park"
              width={1200}
              height={1600}
              sizes="(min-width: 1024px) 440px, (min-width: 480px) 440px, calc(100vw - 40px)"
              className="block h-full w-full object-cover object-[50%_90%]"
              quality={95}
              draggable={false}
              data-protect-photo
            />
            <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />
          </Reveal>
          <div className="min-w-0 max-w-[480px] lg:justify-self-start">
            <Reveal delay={0.05}>
              <h2 className={H2}>How it works</h2>
            </Reveal>
            <div className="mt-6 space-y-6">
              {STEPS.map((s, i) => (
                <Reveal key={s.title} delay={0.08 + i * 0.06} className="space-y-1.5">
                  <h3 className="text-[19px] font-semibold leading-[1.25] tracking-[-0.015em] text-ink">{s.title}</h3>
                  <p className="text-[15px] font-normal leading-[1.6] text-muted">{s.body}</p>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.24}>
              <p className="mt-6 text-[14px] font-medium text-ink">Free to join, public places only, and no payments between members.</p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. Meet up for a movie (cream): the cinema photo, uncropped at 4:3 in a 12px frame, beside the copy. */}
      <section className={`band-wash ${BAND}`}>
        <div className={`${WRAP} ${SPLIT}`}>
          <Reveal variant="media" className={`relative w-full max-w-[520px] lg:justify-self-end ${FEATURE}`}>
            <Image
              src="/images/camille/cinema.webp"
              alt="Two friends smiling together in a movie theater before a screening"
              width={1440}
              height={1080}
              sizes="(min-width: 1024px) 520px, (min-width: 640px) 520px, 100vw"
              className="block h-auto w-full"
              quality={95}
              draggable={false}
              data-protect-photo
            />
            <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />
          </Reveal>
          <Reveal delay={0.08} className="min-w-0 max-w-[44ch] space-y-4 lg:justify-self-start">
            <h2 className={H2}>Meet up for a movie</h2>
            <p className={BODY}>
              A Friday screening, a weekend matinee, or dinner after the credits. Pick a theater and showtime, open a couple of
              seats, and turn a solo movie night into a relaxed night out.
            </p>
          </Reveal>
        </div>
      </section>

      {/* 5. Two people, or a small group (white): copy and the formats line beside the uncropped park selfie (3:4). */}
      <section className={`band-ground ${BAND}`}>
        <div className={`${WRAP} ${SPLIT}`}>
          <Reveal className="order-2 min-w-0 max-w-[460px] lg:order-none lg:justify-self-end">
            <h2 className={H2}>Two people, or a small group</h2>
            <p className={`mt-4 max-w-[46ch] ${BODY}`}>
              Maybe you just moved to town, you&apos;re visiting for a bit, or you&apos;ve lived here for years and want a few
              new friends who enjoy the same things. Pull up a chair for two, or make it four. Everyone starts with one simple
              plan.
            </p>
            <p className="mt-5 text-[15px] font-medium text-ink">{FORMAT_LINE}</p>
          </Reveal>
          <Reveal variant="media" delay={0.08} className={`relative w-full max-w-[360px] lg:max-w-[380px] lg:justify-self-start ${FEATURE}`}>
            <Image
              src="/images/hero/park-walk.webp"
              alt="Camille and a new friend taking a selfie on a park path after a walk"
              width={1200}
              height={1600}
              sizes="(min-width: 1024px) 380px, 360px"
              className="block h-auto w-full"
              quality={95}
              draggable={false}
              data-protect-photo
            />
            <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />
          </Reveal>
        </div>
      </section>

      {/* 6. City boards (cream): three open columns in a fixed order, each settling in 70ms after the last. */}
      <section className={`band-wash ${BAND}`}>
        <div className={WRAP}>
          <Reveal>
            <SectionHeading title="Pick a city board" lead={"Three cities for now. Pick yours and see what's coming up."} />
          </Reveal>
          <div className="grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {MARKETS.map((m, i) => (
              <Reveal key={m.slug} variant="media" delay={i * 0.07}>
                <CityLoungeCard market={m} counts={counts[m.slug]} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Closing band: #0D1B1E ink, headline and line on the left, one pale mint pill button on the right from sm. */}
      <section className="band-ink py-10 lg:py-12">
        <Reveal className={`${WRAP} flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between`}>
          <div className="min-w-0">
            <h2 className="max-w-[680px] text-[32px] font-bold leading-[1.15] tracking-[-0.025em] text-[#F8FAF8] md:text-[44px]">See who is free</h2>
            <p className="mt-3 max-w-[46ch] text-[16px] font-normal leading-[1.6] text-[#F8FAF8]/80">
              Metro Manila, Cebu City, and Phnom Penh. One board each, free to join.
            </p>
          </div>
          <Link href="/meetups" className="btn-on-ink shrink-0 self-start sm:self-auto">Browse open plans</Link>
        </Reveal>
      </section>
    </div>
  );
}
