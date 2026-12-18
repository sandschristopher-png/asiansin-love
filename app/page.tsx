import Image from 'next/image';
import Link from 'next/link';
import { PreviewNotice, SectionHeading } from '@/components/site/SectionHeading';
import { HomeHero } from '@/components/home/HomeHero';
import { CityPills } from '@/components/home/CityPills';
import { HomeCityBoard, HomeCityProvider } from '@/components/home/HomeCity';
import { MeetupCard } from '@/components/board/MeetupCard';
import { EmptyBoardPanel } from '@/components/board/EmptyBoard';
import { CityLoungeCard } from '@/components/board/CityLoungeCard';
import { getAllCounts, getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MEETUP_LIST, balancedCount } from '@/lib/board/grid';
import { HERO_CITIES, type HeroCityKey } from '@/lib/cityHero';
import { MARKETS } from '@/lib/markets';

export const dynamic = 'force-dynamic';

/** One container and one band rhythm for every homepage section below the hero. */
const WRAP = 'mx-auto max-w-[1120px] px-5 sm:px-6 lg:px-8';
const BAND = 'py-12 lg:py-16';
const H2 = 'text-[30px] font-bold leading-[1.15] tracking-[-0.025em] text-ink md:text-[40px]';
const BODY = 'text-[16px] font-normal leading-[1.6] text-muted';

/** How it works: three plain columns, a title and one sentence each. No counters, no dividers. */
const STEPS = [
  { title: 'Post a plan', body: 'Pick a public place, a day this week and how many seats are open.' },
  { title: 'Ask for a seat', body: 'Pick a plan that fits your week and send a request. The host confirms, and contact details stay private until you meet.' },
  { title: 'Meet in public', body: 'Meet at the place on the plan and check in together. The meetup leaves the board when its time slot ends.' },
];

export default async function Home() {
  // Each city's board is rendered here and mounted at once, so the city tabs switch instantly. Trimmed to a short list.
  const [boards, counts] = await Promise.all([Promise.all(HERO_CITIES.map((c) => getBoard(c.key, 6))), getAllCounts()]);
  const emptyCities = HERO_CITIES.filter((_, i) => boards[i].length === 0).map((c) => c.key);
  const panels = Object.fromEntries(
    HERO_CITIES.map((c, i) => {
      const list = boards[i].slice(0, balancedCount(boards[i].length));
      return [
        c.key,
        list.length === 0 ? (
          <EmptyBoardPanel cityName={c.label} tight />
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

      {/* 1. Hero: Camille in the denim jacket, uncropped, plain headline bottom-left over one scrim. */}
      <HomeHero />

      {/* Flat bands alternate below the hero, with no rules between them: sand, white, sand, white, sand, ink. */}
      {/* 2. How it works (sand): Camille on the grass, uncropped and compact, beside three plain columns. */}
      <section className={`band-wash mt-12 lg:mt-16 ${BAND}`}>
        <div className={`${WRAP} grid items-center gap-10 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-16`}>
          <Image
            src="/images/hero/park-solo.webp"
            alt="Camille, our editorial host, sitting cross-legged on the grass in a city park"
            width={1200}
            height={1600}
            sizes="(min-width: 1024px) 320px, 280px"
            className="order-2 block h-auto w-full max-w-[280px] rounded-[8px] lg:order-none lg:max-w-[320px]"
          />
          <div className="min-w-0">
            <h2 className={H2}>How it works</h2>
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {STEPS.map((s) => (
                <div key={s.title} className="space-y-2">
                  <h3 className="text-[19px] font-semibold leading-[1.25] tracking-[-0.015em] text-ink">{s.title}</h3>
                  <p className="text-[15px] font-normal leading-[1.6] text-muted">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. This week's board (white): the city tabs drive the board heading and its meetups. */}
      <HomeCityProvider>
        <section className="band-ground py-12 lg:py-14">
          <div className={WRAP}>
            <CityPills />
            <div className="mt-8 md:mt-10">
              <HomeCityBoard panels={panels} emptyCities={emptyCities} />
            </div>
          </div>
        </section>
      </HomeCityProvider>

      {/* 4. Meet up for a movie (sand): the cinema photo, uncropped at 4:3, beside the copy. */}
      <section className={`band-wash ${BAND}`}>
        <div className={`${WRAP} grid items-center gap-8 lg:grid-cols-12 lg:gap-12`}>
          <Image
            src="/images/camille/cinema.webp"
            alt="Two friends smiling together in a movie theater before a screening"
            width={1440}
            height={1080}
            sizes="(min-width: 1120px) 610px, (min-width: 1024px) 55vw, 540px"
            className="block h-auto w-full max-w-[540px] rounded-[8px] lg:col-span-7 lg:max-w-none"
          />
          <div className="min-w-0 max-w-[44ch] space-y-4 lg:col-span-5">
            <h2 className={H2}>Meet up for a movie</h2>
            <p className={BODY}>
              A Friday screening, a weekend matinee, or dinner after the credits. Pick a theater and showtime, open a couple of
              seats, and share the row with people from your city.
            </p>
          </div>
        </div>
      </section>

      {/* 5. Two people, or a small group (white): the park selfie, uncropped and width-capped so the band stays short. */}
      <section className={`band-ground ${BAND}`}>
        <div className={`${WRAP} grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:gap-16`}>
          <div className="order-2 min-w-0 space-y-4 md:order-none">
            <h2 className={H2}>Two people, or a small group</h2>
            <p className={`max-w-[46ch] ${BODY}`}>
              Plans stay small, from a walk for two up to six people, so everyone actually talks. New in town, a local
              who wants a wider circle, or here for a few months: everyone starts with one plan.
            </p>
          </div>
          <Image
            src="/images/hero/park-walk.webp"
            alt="Camille and a new friend taking a selfie on a park path after a walk"
            width={1200}
            height={1600}
            sizes="(min-width: 1024px) 340px, 300px"
            className="block h-auto w-full max-w-[300px] rounded-[8px] md:justify-self-end lg:max-w-[340px]"
          />
        </div>
      </section>

      {/* 6. City boards (sand): the three cities in a fixed order, uncropped, plain type underneath. */}
      <section className={`band-wash ${BAND}`}>
        <div className={WRAP}>
          <SectionHeading title="Pick a city board" />
          <div className="mt-4 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {MARKETS.map((m) => (
              <CityLoungeCard key={m.slug} market={m} counts={counts[m.slug]} />
            ))}
          </div>
        </div>
      </section>

      {/* 7. Closing band: #0D1B1E ink, plain type, one squared light-outlined button. */}
      <section className="band-ink py-14 lg:py-16">
        <div className={WRAP}>
          <h2 className="max-w-[680px] text-[32px] font-bold leading-[1.15] tracking-[-0.025em] text-[#F8FAF8] md:text-[48px]">See who is free this week</h2>
          <p className="mt-4 max-w-[46ch] text-[16px] font-normal leading-[1.6] text-[#F8FAF8]/80">
            Manila, Cebu City and Phnom Penh. One board each, with meetups up to two weeks ahead.
          </p>
          <div className="mt-8">
            <Link href="/meetups" className="btn-on-ink">Browse open meetups</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
