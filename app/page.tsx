import Link from 'next/link';
import type { CSSProperties } from 'react';
import { PlanTicker } from '@/components/home/PlanTicker';
import { ScrollReveal } from '@/components/site/ScrollReveal';
import { EditorialPhoto } from '@/components/site/EditorialPhoto';
import { Accent, Eyebrow, SectionHeading, PreviewNotice } from '@/components/site/SectionHeading';
import { MeetupCard } from '@/components/board/MeetupCard';
import { CityLoungeCard } from '@/components/board/CityLoungeCard';
import { EmptyBoardPanel, OpenSlotCard } from '@/components/board/EmptyBoard';
import { getAllCounts, getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MARKETS } from '@/lib/markets';

export const dynamic = 'force-dynamic';

/** The house rules, as hairline-divided 01 / 02 / 03 index rows (no icons). */
const RULES = [
  {
    title: 'Public places only',
    body: 'Every meetup names a public cafe, park, mall or restaurant. No home addresses, no condos, no hotel rooms.',
  },
  {
    title: 'Boards reset every week',
    body: 'Meetups drop off when their time slot ends, so the board is always this week’s plans, never an old feed.',
  },
  {
    title: 'Details stay masked',
    body: 'No numbers, handles or links on the board. Contact details stay masked until you meet in person.',
  },
];

export default async function Home() {
  const now = new Date();
  const [tables, counts] = await Promise.all([getBoard(null, 12), getAllCounts()]);
  // One meetup per city first, so the homepage shows the spread of the three boards.
  const picked = [
    ...MARKETS.map((m) => tables.find((t) => t.city === m.slug)).filter((t): t is NonNullable<typeof t> => Boolean(t)),
    ...tables,
  ].filter((t, i, all) => all.findIndex((x) => x.id === t.id) === i).slice(0, 3);

  return (
    <div className="overflow-x-clip">
      {previewFixturesOn() && <PreviewNotice />}

      {/* 1. Hero: what Meet in Asia is, beside one full uncropped photo. On phones the photo comes first. */}
      <section className="relative isolate border-b border-hairline">
        <div aria-hidden className="ambient-glow ambient-glow-hero" />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-8 md:px-6 md:py-16 lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:items-center lg:gap-12 lg:py-20">
          <div className="flex min-w-0 flex-col items-start">
            <Eyebrow className="mb-5">Cebu City · Manila · Phnom Penh</Eyebrow>
            <ScrollReveal as="h1" variant="mask" className="display text-[34px] font-semibold text-ink sm:text-[44px] lg:text-[38px] xl:text-[46px]">
              <span className="reveal-mask">
                <span className="reveal-line">
                  Meet new friends over{' '}
                  <span className="whitespace-nowrap"><Accent>coffee</Accent>.</span>
                </span>
              </span>
              <span className="reveal-mask">
                <span className="reveal-line" style={{ '--line-delay': '90ms' } as CSSProperties}>Boards reset every week.</span>
              </span>
            </ScrollReveal>
            <ScrollReveal delay={180} className="flex w-full min-w-0 flex-col items-start">
              <p className="mt-5 max-w-[540px] text-[16px] leading-relaxed text-ink-soft md:text-[18px]">
                Post a public meetup, grab a seat at someone else&apos;s, and make new friends in person: coffee, park walks and
                small-group plans. Public places only, 18+.
              </p>
              <div className="mt-6 flex w-full min-w-0">
                <PlanTicker />
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link href="/meetups" className="btn-primary">See this week&apos;s board</Link>
                <Link href="/meetups/new" className="link text-sm font-semibold">+ Post a meetup</Link>
              </div>
            </ScrollReveal>
          </div>

          <ScrollReveal as="figure" variant="right" delay={120} className="order-first min-w-0 lg:order-none">
            <EditorialPhoto
              src="/images/camille/hero.webp"
              alt="Camille, our editorial host, with an iced coffee at a sidewalk cafe table"
              width={2000}
              height={1125}
              sizes="(min-width: 1152px) 520px, (min-width: 1024px) 45vw, 100vw"
              caption="Camille, our editorial host, not a member."
              priority
            />
          </ScrollReveal>
        </div>
      </section>

      {/* 2. Public places and the weekly reset: sand band, one centered full photo, hairline index rows. */}
      <section className="band-sand border-b border-hairline">
        <div className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
          <ScrollReveal className="mx-auto max-w-[640px] space-y-2 text-center">
            <Eyebrow>Public places, weekly reset</Eyebrow>
            <h2 className="display text-[28px] font-semibold md:text-[36px]">
              Simple rules that keep it <Accent>friendly</Accent>.
            </h2>
          </ScrollReveal>
          <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-16">
            <ScrollReveal as="figure" variant="left" className="mx-auto w-full max-w-md">
              <EditorialPhoto
                src="/images/hero/park-solo.webp"
                alt="Camille sitting on the grass in a city park"
                width={1200}
                height={1600}
                sizes="(min-width: 768px) 448px, 100vw"
                caption="Between plans in the park. Camille is our editorial host, not a member."
              />
            </ScrollReveal>
            <div>
              <ol>
                {RULES.map((r, i) => (
                  <ScrollReveal as="li" key={r.title} delay={i * 70} className="index-row grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-4 gap-y-1 py-6 md:grid-cols-[4rem_minmax(0,1fr)] md:gap-x-6">
                    <span className="num pt-0.5 text-[13px] font-semibold tracking-[0.08em] text-accent-strong">{String(i + 1).padStart(2, '0')}</span>
                    <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">{r.title}</h3>
                    <p className="col-start-2 text-[15px] leading-relaxed text-ink-soft">{r.body}</p>
                  </ScrollReveal>
                ))}
              </ol>
              <div className="mt-6">
                <Link href="/safety" className="link text-sm">Read the safety guide</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. This week's board: live Meetup Cards (city tints, no icons), then the three city boards. */}
      <section className="border-b border-hairline">
        <div className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
          <ScrollReveal>
            <SectionHeading
              eyebrow="This week's board"
              title={<>Meetups with open <Accent>seats</Accent></>}
              lead="Each card shows where, when, who is hosting and how many seats are left."
              action={{ href: '/meetups', label: 'All meetups this week' }}
            />
          </ScrollReveal>
          {picked.length === 0 ? (
            <EmptyBoardPanel cityName="your city" />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {picked.map((t, i) => (
                <ScrollReveal key={t.id} delay={i * 70} className="h-full">
                  <MeetupCard meetup={t} now={now} showCity />
                </ScrollReveal>
              ))}
              {picked.length < 3 && (
                <ScrollReveal delay={picked.length * 70} className="h-full">
                  <OpenSlotCard cityName="your city" first={false} />
                </ScrollReveal>
              )}
            </div>
          )}

          <div className="mt-16 md:mt-20">
            <ScrollReveal>
              <SectionHeading
                eyebrow="Three city boards"
                title={<>Pick your <Accent>city</Accent></>}
                action={{ href: '/cities', label: 'All cities' }}
              />
            </ScrollReveal>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {MARKETS.map((m, i) => (
                <ScrollReveal key={m.slug} delay={i * 70} className="h-full">
                  <CityLoungeCard market={m} counts={counts[m.slug]} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Real casual meetups: white band, full photo and copy side by side on desktop, stacked on phones. */}
      <section className="band-white border-b border-hairline">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2 md:items-center md:gap-16 md:px-6 md:py-24">
          <ScrollReveal as="figure" variant="left" className="mx-auto w-full max-w-md md:max-w-none">
            <EditorialPhoto
              src="/images/hero/park-walk.webp"
              alt="Camille and a new friend taking a selfie on a park path after a walk"
              width={1200}
              height={1600}
              sizes="(min-width: 1152px) 520px, (min-width: 768px) 45vw, 100vw"
              caption="Two people who just met up for a morning walk. Editorial photo: no one pictured is a member."
            />
          </ScrollReveal>
          <ScrollReveal variant="right" delay={90} className="min-w-0 space-y-4">
            <Eyebrow>Real casual meetups</Eyebrow>
            <h2 className="display text-[28px] font-semibold md:text-[36px]">
              A walk, an iced coffee, an <Accent>easy</Accent> hello.
            </h2>
            <p className="text-[16px] leading-relaxed text-ink-soft">
              Most meetups are simple: a lap around the park before work, an iced coffee on a Saturday, a Friday movie. Someone
              posts the plan and names a public place, someone else grabs a seat, and two people who had never met are out for a
              walk the same week.
            </p>
            <p className="text-[16px] leading-relaxed text-ink-soft">
              Groups stay small, three to six people or a simple coffee for two, so everyone actually talks. When you meet, you
              check in together with a rotating code, and every real meetup adds to a Met IRL count nobody can buy.
            </p>
            <p className="text-[16px] leading-relaxed text-ink-soft">
              New in town, a local who wants a wider circle, or here for a few months: everyone starts with one plan.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* 5. Closing band: deep charcoal-teal, soft ambient glow, spacious type, a quiet light-outlined button. */}
      <section className="band-night relative isolate">
        <div aria-hidden className="ambient-glow ambient-glow-night" />
        <ScrollReveal className="relative mx-auto max-w-3xl px-4 py-20 text-center md:px-6 md:py-32">
          <Eyebrow onNight>This week</Eyebrow>
          <h2 className="display mt-3 text-[32px] font-semibold text-[#F7F8F7] md:text-[48px]">
            Come for the coffee, stay for the <Accent onNight>people</Accent>.
          </h2>
          <p className="mx-auto mt-5 max-w-[520px] text-[16px] leading-relaxed text-[#F7F8F7]/70 md:text-[18px]">
            Three cities, one board each, reset every week. Find a plan that suits your Saturday.
          </p>
          <div className="mt-10">
            <Link href="/meetups" className="btn-on-night">Browse this week&apos;s board</Link>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
