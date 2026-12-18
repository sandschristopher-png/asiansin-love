import Image from 'next/image';
import Link from 'next/link';
import { Accent, Eyebrow, PreviewNotice, SectionHeading } from '@/components/site/SectionHeading';
import { HomeHero } from '@/components/home/HomeHero';
import { CityPills } from '@/components/home/CityPills';
import { HomeCityBoard, HomeCityProvider } from '@/components/home/HomeCity';
import { MeetupCard } from '@/components/board/MeetupCard';
import { EmptyBoardPanel } from '@/components/board/EmptyBoard';
import { CityLoungeCard } from '@/components/board/CityLoungeCard';
import { getAllCounts, getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MEETUP_LIST, balancedCount } from '@/lib/board/grid';
import { plural } from '@/lib/board/format';
import { HERO_CITIES, type HeroCityKey } from '@/lib/cityHero';
import { MARKETS } from '@/lib/markets';

export const dynamic = 'force-dynamic';

/** One container and one band rhythm for every homepage section. */
const WRAP = 'mx-auto max-w-[1120px] px-5 sm:px-6 lg:px-8';
const BAND = 'py-16 md:py-24';

/** How it works: three open, hairline-divided rows, one sentence each. */
const STEPS = [
  { title: 'Post a plan', body: 'Pick a public cafe, park or coworking spot, a day this week and how many seats are open.' },
  { title: 'Grab a seat', body: 'Ask for a seat at a plan that suits you; the host confirms and details stay masked until you meet.' },
  { title: 'Meet in public', body: 'Check in together with a rotating code, then the board resets for next week.' },
];

export default async function Home() {
  // Each city's board is rendered here and mounted at once, so the city tabs switch instantly. Trimmed to a short list.
  const [boards, counts] = await Promise.all([Promise.all(HERO_CITIES.map((c) => getBoard(c.key, 6))), getAllCounts()]);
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

  // THIS WEEK ticker: the open count, then each city that has meetups.
  const total = MARKETS.reduce((n, m) => n + counts[m.slug].tables_open, 0);
  const ticker =
    total > 0
      ? [`${plural(total, 'meetup', 'meetups')} open`, ...MARKETS.filter((m) => counts[m.slug].tables_open > 0).map((m) => `${m.name} ${counts[m.slug].tables_open}`)]
      : ['Be the first to post this week'];

  return (
    <div className="overflow-x-clip">
      {previewFixturesOn() && <PreviewNotice />}

      {/* 1. Hero: Camille with an iced coffee, uncropped, text bottom-left over one scrim. */}
      <HomeHero ticker={ticker} />

      {/* 2. How it works: a full-bleed wash band, Camille on the grass beside three open rows. */}
      <section className={`band-wash mt-16 md:mt-24 ${BAND}`}>
        <div className={`${WRAP} grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-start md:gap-16`}>
          <figure className="order-2 md:order-none">
            <Image
              src="/images/hero/park-solo.webp"
              alt="Camille, our editorial host, sitting cross-legged on the grass in a city park with a yoga mat and water bottle"
              width={1200}
              height={1600}
              sizes="(min-width: 768px) 448px, 100vw"
              className="block h-auto w-full max-w-md rounded-[8px]"
            />
          </figure>
          <div className="min-w-0 md:pt-4">
            <h2 className="display text-[30px] font-semibold text-ink md:text-[40px]">How it works</h2>
            <ol className="mt-8">
              {STEPS.map((s, i) => (
                <li key={s.title} className="ledger-row grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 py-6 md:grid-cols-[4rem_minmax(0,1fr)] md:py-7">
                  <span className="num pt-1 text-[13px] font-semibold tracking-[0.06em] text-accent-strong">{String(i + 1).padStart(2, '0')}</span>
                  <span className="min-w-0 space-y-1.5">
                    <h3 className="text-[19px] font-semibold leading-snug text-ink">{s.title}</h3>
                    <p className="text-[15px] leading-relaxed text-muted">{s.body}</p>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 3. This week's board: the city tabs drive one open ledger of meetups. */}
      <HomeCityProvider>
        <section className={`band-ground ${BAND}`}>
          <div className={WRAP}>
            <Eyebrow>This week&apos;s board</Eyebrow>
            <div className="mt-4">
              <CityPills />
            </div>
            <div className="mt-10 md:mt-12">
              <HomeCityBoard panels={panels} />
            </div>
          </div>
        </section>
      </HomeCityProvider>

      {/* 4. Matcha and park moments: two uncropped photos, each beside its text on the open white surface. */}
      <section className={`band-white ${BAND}`}>
        <div className={`${WRAP} space-y-16 md:space-y-24`}>
          <div className="grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center md:gap-16">
            <Image
              src="/images/camille/matcha.webp"
              alt="Camille, our editorial host, holding an iced matcha at a cafe"
              width={1400}
              height={1400}
              sizes="(min-width: 768px) 448px, 100vw"
              className="block h-auto w-full max-w-md rounded-[8px]"
            />
            <div className="min-w-0 space-y-4">
              <Eyebrow>Real casual meetups</Eyebrow>
              <h2 className="display text-[30px] font-semibold text-ink md:text-[40px]">
                A walk, an iced <Accent>coffee</Accent>, an easy hello.
              </h2>
              <p className="max-w-[520px] text-[16px] leading-relaxed text-muted">
                Most meetups are simple: a lap around the park before work, an iced coffee on a Saturday, a Friday movie. Someone
                posts the plan and names a public place, someone else grabs a seat, and two people who had never met are out for a
                walk the same week.
              </p>
            </div>
          </div>
          <div className="grid gap-10 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:items-center md:gap-16">
            <div className="order-2 min-w-0 space-y-4 md:order-none">
              <Eyebrow>Small groups</Eyebrow>
              <p className="max-w-[520px] text-[16px] leading-relaxed text-muted">
                Groups stay small, three to six people or a simple coffee for two, so everyone actually talks. New in town, a local
                who wants a wider circle, or here for a few months: everyone starts with one plan.
              </p>
            </div>
            <Image
              src="/images/hero/park-walk.webp"
              alt="Camille and a new friend taking a selfie on a park path after a walk"
              width={1200}
              height={1600}
              sizes="(min-width: 768px) 448px, 100vw"
              className="block h-auto w-full max-w-md rounded-[8px] md:justify-self-end"
            />
          </div>
        </div>
      </section>

      {/* 5. City cards: the three launch cities, uncropped, plain type underneath. */}
      <section className={`band-wash ${BAND}`}>
        <div className={WRAP}>
          <SectionHeading eyebrow="Launch cities" title={<>Pick a city <Accent>board</Accent></>} />
          <div className="mt-4 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {MARKETS.map((m) => (
              <CityLoungeCard key={m.slug} market={m} counts={counts[m.slug]} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. Closing band: ink, open type, one squared light-outlined button. */}
      <section className={`band-ink ${BAND}`}>
        <div className={WRAP}>
          <h2 className="display max-w-[680px] text-[32px] font-semibold text-[#F8FAF8] md:text-[48px]">
            Come for the coffee, stay for the <Accent onDark>people</Accent>.
          </h2>
          <p className="mt-5 max-w-[520px] text-[16px] leading-relaxed text-[#F8FAF8]/80">
            Manila, Cebu and Phnom Penh. One board each, reset every week.
          </p>
          <div className="mt-10">
            <Link href="/meetups" className="btn-on-ink">Browse this week&apos;s board</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
