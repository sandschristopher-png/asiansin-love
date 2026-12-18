import Link from 'next/link';
import { ScrollReveal } from '@/components/site/ScrollReveal';
import { EditorialPhoto } from '@/components/site/EditorialPhoto';
import { Eyebrow, PreviewNotice } from '@/components/site/SectionHeading';
import { CityHeroStage } from '@/components/home/CityHeroStage';
import { HomeCityBoard, HomeCityProvider } from '@/components/home/HomeCity';
import { MeetupCard } from '@/components/board/MeetupCard';
import { EmptyBoardPanel } from '@/components/board/EmptyBoard';
import { getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { meetupGridClass } from '@/lib/board/grid';
import { cityName } from '@/lib/markets';
import { HERO_CITIES, type HeroCityKey } from '@/lib/cityHero';

export const dynamic = 'force-dynamic';

/** One container and one band rhythm for every homepage section. */
const WRAP = 'mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8';
const BAND = 'py-12 md:py-16';

/** How it works: three steps, tabular numerals, three-word titles, one sentence each. */
const STEPS = [
  { title: 'Post a plan', body: 'Pick a public cafe, park or coworking spot, a day this week and how many seats are open.' },
  { title: 'Grab a seat', body: 'Ask for a seat at a plan that suits you; the host confirms and details stay masked until you meet.' },
  { title: 'Meet in public', body: 'Check in together with a rotating code, then the board resets for next week.' },
];

export default async function Home() {
  // Each city's board is rendered here and mounted at once, so the hero and board tabs switch instantly.
  const boards = await Promise.all(HERO_CITIES.map((c) => getBoard(c.key, 4)));
  const panels = Object.fromEntries(
    HERO_CITIES.map((c, i) => [
      c.key,
      boards[i].length === 0 ? (
        <EmptyBoardPanel cityName={c.label} />
      ) : (
        <div className={meetupGridClass(boards[i].length)}>
          {boards[i].map((t) => (
            <MeetupCard key={t.id} meetup={t} />
          ))}
        </div>
      ),
    ]),
  ) as Record<HeroCityKey, React.ReactNode>;

  return (
    <div className="overflow-x-clip">
      {previewFixturesOn() && <PreviewNotice />}

      <HomeCityProvider>
        {/* 1. The city stage: opens on Manila; the oversized city names are the control. */}
        <section className="pt-6 md:pt-10">
          <div className={WRAP}>
            <CityHeroStage />
          </div>
        </section>

        {/* 2. This week's board for the active city, synced with the hero. */}
        <section className={BAND}>
          <div className={WRAP}>
            <HomeCityBoard panels={panels} />
          </div>
        </section>
      </HomeCityProvider>

      {/* 3. How it works: one flat three-column row. */}
      <section className={`band-sand border-y border-hairline ${BAND}`}>
        <div className={WRAP}>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink md:text-[26px]">How it works</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
            {STEPS.map((s, i) => (
              <ScrollReveal as="li" key={s.title} delay={i * 70} className="index-row space-y-2 pt-5 after:hidden">
                <span className="num block text-[13px] font-semibold tracking-[0.08em] text-mint-deep">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="text-[16px] font-semibold leading-snug text-ink">{s.title}</h3>
                <p className="text-[14px] leading-relaxed text-muted">{s.body}</p>
              </ScrollReveal>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Real casual meetups: full uncropped photo and copy, side by side on desktop, stacked on phones. */}
      <section className={`band-white border-b border-hairline ${BAND}`}>
        <div className={`${WRAP} grid gap-10 md:grid-cols-2 md:items-center md:gap-16`}>
          <ScrollReveal as="figure" variant="left" className="mx-auto w-full max-w-md md:max-w-none">
            <EditorialPhoto
              src="/images/hero/park-walk.webp"
              alt="Camille and a new friend taking a selfie on a park path after a walk"
              width={1200}
              height={1600}
              sizes="(min-width: 1120px) 500px, (min-width: 768px) 45vw, 100vw"
              caption="Two people who just met up for a morning walk. Editorial photo: no one pictured is a member."
            />
          </ScrollReveal>
          <ScrollReveal variant="right" delay={90} className="min-w-0 space-y-4">
            <Eyebrow>Real casual meetups</Eyebrow>
            <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink md:text-[26px]">A walk, an iced coffee, an easy hello.</h2>
            <p className="text-[15px] leading-relaxed text-muted">
              Most meetups are simple: a lap around the park before work, an iced coffee on a Saturday, a Friday movie. Someone
              posts the plan and names a public place, someone else grabs a seat, and two people who had never met are out for a
              walk the same week.
            </p>
            <p className="text-[15px] leading-relaxed text-muted">
              Groups stay small, three to six people or a simple coffee for two, so everyone actually talks. New in town, a local
              who wants a wider circle, or here for a few months: everyone starts with one plan.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* 5. Closing band: charcoal, soft ambient glow, one quiet light-outlined button. */}
      <section className="band-night relative isolate">
        <div aria-hidden className="ambient-glow ambient-glow-night" />
        <ScrollReveal className={`relative ${WRAP} ${BAND} text-center`}>
          <h2 className="mx-auto max-w-[640px] text-[28px] font-semibold tracking-[-0.02em] text-[#F7F9F8] md:text-[40px]">
            Come for the coffee, stay for the people.
          </h2>
          <p className="mx-auto mt-4 max-w-[520px] text-[15px] leading-relaxed text-[#F7F9F8]/70">
            {HERO_CITIES.map((c) => cityName(c.key)).join(', ')}. One board each, reset every week.
          </p>
          <div className="mt-8">
            <Link href="/meetups" className="btn-on-night">Browse this week&apos;s board</Link>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
