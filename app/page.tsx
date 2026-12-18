import Link from 'next/link';
import { ScrollReveal } from '@/components/site/ScrollReveal';
import { EditorialPhoto } from '@/components/site/EditorialPhoto';
import { Accent, Eyebrow, PreviewNotice } from '@/components/site/SectionHeading';
import { HomeHero } from '@/components/home/HomeHero';
import { CityPills } from '@/components/home/CityPills';
import { HomeCityBoard, HomeCityProvider } from '@/components/home/HomeCity';
import { MeetupCard } from '@/components/board/MeetupCard';
import { EmptyBoardPanel } from '@/components/board/EmptyBoard';
import { getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { balancedCount, meetupGridClass } from '@/lib/board/grid';
import { HERO_CITIES, type HeroCityKey } from '@/lib/cityHero';

export const dynamic = 'force-dynamic';

/** One container and one band rhythm for every homepage section. */
const WRAP = 'mx-auto max-w-[1120px] px-5 sm:px-6 lg:px-8';
const BAND = 'py-14 md:py-20';

/** How it works: three soft cards, one sentence each. */
const STEPS = [
  { title: 'Post a plan', body: 'Pick a public cafe, park or coworking spot, a day this week and how many seats are open.' },
  { title: 'Grab a seat', body: 'Ask for a seat at a plan that suits you; the host confirms and details stay masked until you meet.' },
  { title: 'Meet in public', body: 'Check in together with a rotating code, then the board resets for next week.' },
];

export default async function Home() {
  // Each city's board is rendered here and mounted at once, so the pills switch instantly. Trimmed to a balanced set.
  const boards = await Promise.all(HERO_CITIES.map((c) => getBoard(c.key, 6)));
  const panels = Object.fromEntries(
    HERO_CITIES.map((c, i) => {
      const list = boards[i].slice(0, balancedCount(boards[i].length));
      return [
        c.key,
        list.length === 0 ? (
          <EmptyBoardPanel cityName={c.label} />
        ) : (
          <div className={meetupGridClass(list.length)}>
            {list.map((t) => (
              <MeetupCard key={t.id} meetup={t} />
            ))}
          </div>
        ),
      ];
    }),
  ) as Record<HeroCityKey, React.ReactNode>;

  return (
    <div className="overflow-x-clip">
      {previewFixturesOn() && <PreviewNotice />}

      {/* 1. Full-bleed hero: one photo, one line. */}
      <HomeHero />

      <HomeCityProvider>
        {/* 2. The one city control, directly under the hero; it drives the board heading and listings below. */}
        <section className={`${BAND} !pt-10 md:!pt-12`}>
          <div className={WRAP}>
            <CityPills />
            <div className="mt-10 md:mt-12">
              <HomeCityBoard panels={panels} />
            </div>
          </div>
        </section>
      </HomeCityProvider>

      {/* 3. How it works: three soft cards. */}
      <section className="pb-14 md:pb-20">
        <div className={WRAP}>
          <h2 className="text-[26px] font-semibold tracking-[-0.025em] text-ink md:text-[32px]">How it works</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <ScrollReveal as="li" key={s.title} delay={i * 70} className="soft-panel space-y-3 p-6 md:p-7">
                <span className="step-dot num">{i + 1}</span>
                <h3 className="pt-2 text-[18px] font-semibold leading-snug text-ink">{s.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted">{s.body}</p>
              </ScrollReveal>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Real casual meetups: full uncropped photo and copy, side by side on desktop, stacked on phones. */}
      <section className="pb-14 md:pb-20">
        <div className={`${WRAP} grid gap-10 md:grid-cols-2 md:items-center md:gap-16`}>
          <ScrollReveal as="figure" variant="left" className="mx-auto w-full max-w-md md:max-w-none">
            <EditorialPhoto
              src="/images/hero/park-walk.webp"
              alt="Camille and a new friend taking a selfie on a park path after a walk"
              width={1200}
              height={1600}
              sizes="(min-width: 1120px) 500px, (min-width: 768px) 45vw, 100vw"
            />
          </ScrollReveal>
          <ScrollReveal variant="right" delay={90} className="min-w-0 space-y-4">
            <Eyebrow>Real casual meetups</Eyebrow>
            <h2 className="text-[26px] font-semibold tracking-[-0.025em] text-ink md:text-[32px]">
              A walk, an iced <Accent>coffee</Accent>, an easy hello.
            </h2>
            <p className="text-[16px] leading-relaxed text-muted">
              Most meetups are simple: a lap around the park before work, an iced coffee on a Saturday, a Friday movie. Someone
              posts the plan and names a public place, someone else grabs a seat, and two people who had never met are out for a
              walk the same week.
            </p>
            <p className="text-[16px] leading-relaxed text-muted">
              Groups stay small, three to six people or a simple coffee for two, so everyone actually talks. New in town, a local
              who wants a wider circle, or here for a few months: everyone starts with one plan.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* 5. Closing invitation: one soft mint panel, one button. */}
      <section className="pb-16 md:pb-24">
        <div className={WRAP}>
          <ScrollReveal className="invite-panel px-6 py-14 text-center md:px-12 md:py-16">
            <h2 className="mx-auto max-w-[640px] text-[28px] font-semibold tracking-[-0.025em] text-ink md:text-[40px]">
              Come for the coffee, stay for the people.
            </h2>
            <p className="mx-auto mt-4 max-w-[520px] text-[16px] leading-relaxed text-muted">
              Manila, Cebu and Phnom Penh. One board each, reset every week.
            </p>
            <div className="mt-8">
              <Link href="/meetups" className="btn-primary">Browse this week&apos;s board</Link>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
