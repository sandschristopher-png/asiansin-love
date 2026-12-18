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

/** One container and one band rhythm for every homepage section. */
const WRAP = 'mx-auto max-w-[1120px] px-5 sm:px-6 lg:px-8';
const BAND = 'py-16 md:py-24';

/** How it works: three plain columns, a title and one sentence each. No counters, no dividers. */
const STEPS = [
  { title: 'Post a plan', body: 'Pick a public place, a day this week and how many seats are open.' },
  { title: 'Ask for a seat', body: 'Ask to join a plan that suits you. The host confirms, and contact details stay masked.' },
  { title: 'Meet in public', body: 'Meet at the place on the plan, check in together, and the board resets next week.' },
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
          <EmptyBoardPanel cityName={c.label} />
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

      {/* 2. How it works: a flat sand band, Camille on the grass beside three plain columns. */}
      <section className={`band-wash mt-16 md:mt-24 ${BAND}`}>
        <div className={`${WRAP} grid gap-12 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-center lg:gap-16`}>
          <Image
            src="/images/hero/park-solo.webp"
            alt="Camille, our editorial host, sitting cross-legged on the grass in a city park"
            width={1200}
            height={1600}
            sizes="(min-width: 1024px) 340px, 400px"
            className="order-2 block h-auto w-full max-w-[400px] rounded-[8px] lg:order-none"
          />
          <div className="min-w-0">
            <h2 className="display text-[30px] font-semibold text-ink md:text-[40px]">How it works</h2>
            <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((s) => (
                <div key={s.title} className="space-y-2">
                  <h3 className="text-[19px] font-semibold leading-snug text-ink">{s.title}</h3>
                  <p className="text-[15px] leading-relaxed text-muted">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. This week's board: the city tabs drive the board heading and its meetups. */}
      <HomeCityProvider>
        <section className={`band-ground ${BAND}`}>
          <div className={WRAP}>
            <CityPills />
            <div className="mt-10 md:mt-12">
              <HomeCityBoard panels={panels} emptyCities={emptyCities} />
            </div>
          </div>
        </section>
      </HomeCityProvider>

      {/* 4. Two editorial moments on one flat sand band: the iced matcha, then the park selfie, each uncropped. */}
      <section className="band-wash">
        <div className={`${WRAP} pt-20 lg:pt-24`}>
          <div className="grid gap-10 md:grid-cols-[minmax(0,420px)_minmax(0,1fr)] md:items-center md:gap-16">
            <Image
              src="/images/camille/matcha.webp"
              alt="Camille, our editorial host, holding an iced matcha at a cafe"
              width={1400}
              height={1400}
              sizes="(min-width: 768px) 420px, 100vw"
              className="block h-auto w-full max-w-[420px] rounded-[8px]"
            />
            <div className="min-w-0 space-y-4">
              <h2 className="display text-[30px] font-semibold text-ink md:text-[40px]">Casual plans, zero pressure.</h2>
              <p className="max-w-[520px] text-[16px] leading-relaxed text-muted">
                Most plans are simple: a lap around the park before work, an iced matcha on a Saturday, a Friday movie. Someone
                posts the plan and names a public place, someone else asks for a seat, and two people who had never met are out the
                same week.
              </p>
            </div>
          </div>
        </div>
        <div className={`${WRAP} py-20 lg:py-24`}>
          <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,400px)] md:items-center md:gap-16">
            <div className="order-2 min-w-0 space-y-4 md:order-none">
              <h2 className="display text-[30px] font-semibold text-ink md:text-[40px]">Small groups, three to six people.</h2>
              <p className="max-w-[520px] text-[16px] leading-relaxed text-muted">
                Groups stay small, three to six people or a quiet catch-up for two, so everyone actually talks. New in town, a local
                who wants a wider circle, or here for a few months: everyone starts with one plan.
              </p>
            </div>
            <Image
              src="/images/hero/park-walk.webp"
              alt="Camille and a new friend taking a selfie on a park path after a walk"
              width={1200}
              height={1600}
              sizes="(min-width: 1024px) 400px, 360px"
              className="block h-auto w-full max-w-[360px] rounded-[8px] md:justify-self-end lg:max-w-[400px]"
            />
          </div>
        </div>
      </section>

      {/* 5. City boards: the three cities, uncropped, plain type underneath. */}
      <section className={`band-ground ${BAND}`}>
        <div className={WRAP}>
          <SectionHeading title="Pick a city board" />
          <div className="mt-4 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {MARKETS.map((m) => (
              <CityLoungeCard key={m.slug} market={m} counts={counts[m.slug]} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. Closing band: #0D1B1E ink, plain type, one squared light-outlined button. */}
      <section className={`band-ink ${BAND}`}>
        <div className={WRAP}>
          <h2 className="display max-w-[680px] text-[32px] font-semibold text-[#F8FAF8] md:text-[48px]">See who is free this week.</h2>
          <p className="mt-5 max-w-[520px] text-[16px] leading-relaxed text-[#F8FAF8]/80">
            Manila, Cebu City and Phnom Penh. One board each, reset every week.
          </p>
          <div className="mt-10">
            <Link href="/meetups" className="btn-on-ink">See this week&apos;s board</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
