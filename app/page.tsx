import Link from 'next/link';
import type { CSSProperties } from 'react';
import { PlanTicker } from '@/components/home/PlanTicker';
import { SectionHeading, PreviewNotice, Accent } from '@/components/site/SectionHeading';
import { ScrollReveal } from '@/components/site/ScrollReveal';
import { Photo } from '@/components/site/Photo';
import { CityLoungeCard } from '@/components/board/CityLoungeCard';
import { MeetupCard } from '@/components/board/MeetupCard';
import { SampleMeetupCard } from '@/components/board/SampleMeetupCard';
import { OpenSlotCard } from '@/components/board/EmptyBoard';
import { getAllCounts, getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MARKETS } from '@/lib/markets';

export const dynamic = 'force-dynamic';

/** Section 2: how the board stays public, masked and accountable, and how it resets. */
const PUBLIC_ROWS = [
  {
    title: 'Public places only',
    body: 'Every meetup card names a public cafe, park, mall or restaurant. No home addresses, no condos, no hotel rooms.',
  },
  {
    title: 'Details stay masked',
    body: 'No numbers, handles or links on the board. A thread opens only after someone accepts, and contact details stay masked there too.',
  },
  {
    title: 'A fresh board every week',
    body: "Meetups drop off when their time slot ends, so the board only shows plans that are still ahead. Each real meetup adds to a Met IRL count nobody can buy.",
  },
];

/** Section 5: who the small-group plans are for. */
const WHO_ROWS = [
  {
    title: 'New in town',
    body: 'Moved for work or school and starting from zero? Join a coffee or a walk and meet people who already know the city.',
  },
  {
    title: 'Locals who want a wider circle',
    body: 'Your friends are busy or moved away. Post a plan for Saturday and see who else is free.',
  },
  {
    title: 'Here for a few weeks or a few years',
    body: 'Find people for a run, a museum trip or a Friday movie. Small groups, daytime plans, 18+.',
  },
];

/**
 * Homepage, five editorial bands: hero (alabaster), public places and the weekly reset (sand), this week's board and
 * the three city boards (alabaster), real casual meetups (white), small groups (sand), and a deep charcoal-teal close.
 * Every photo is shown whole at its natural ratio (never cropped); size comes from the column or a max-w-*.
 */
export default async function Home() {
  const now = new Date();
  const [counts, tables] = await Promise.all([getAllCounts(), getBoard(null, 12)]);
  // One meetup per city first, so the homepage shows the spread of the three boards.
  const picked = [
    ...MARKETS.map((m) => tables.find((t) => t.city === m.slug)).filter((t): t is NonNullable<typeof t> => Boolean(t)),
    ...tables,
  ].filter((t, i, all) => all.findIndex((x) => x.id === t.id) === i).slice(0, 3);

  return (
    <div className="overflow-x-clip">
      {previewFixturesOn() && <PreviewNotice />}

      {/* 1. Hero: on phones the iced coffee photo comes first, then the headline, the locked-height ticker and the CTAs.
          From lg it is a max-w-6xl two-column split with the photo on the right. Headline lines rise out of masks. */}
      <section className="band-alabaster ambient-glow border-b border-hairline">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-14 pt-6 md:px-6 md:pt-10 lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:items-center lg:gap-14 lg:py-20">
          <div className="hero-rise order-1 lg:order-2" style={{ '--i': 1 } as CSSProperties}>
            <Photo
              src="/images/camille/hero.webp"
              alt="Camille, our editorial host, holding an iced coffee at an outdoor cafe table"
              width={2000}
              height={1125}
              sizes="(min-width: 1152px) 520px, (min-width: 1024px) 45vw, 100vw"
              priority
              caption="Camille, our editorial host, over iced coffee. Not a member."
            />
          </div>

          <div className="order-2 flex min-w-0 flex-col items-start lg:order-1">
            <p className="hero-rise eyebrow mb-5" style={{ '--i': 0 } as CSSProperties}>Cebu City · Manila · Phnom Penh</p>
            <h1 className="heading-editorial text-[36px] text-ink sm:text-[44px] lg:text-[44px] xl:text-[52px]">
              <span className="mask-line" style={{ '--i': 0 } as CSSProperties}>
                <span>
                  Meet new friends over <span className="whitespace-nowrap"><Accent>coffee</Accent>.</span>
                </span>
              </span>
              <span className="mask-line" style={{ '--i': 1 } as CSSProperties}>
                <span>Boards reset every week.</span>
              </span>
            </h1>
            <p className="hero-rise mt-5 max-w-[520px] text-[16px] leading-relaxed text-ink-soft md:text-[18px]" style={{ '--i': 2 } as CSSProperties}>
              Post a public meetup, grab a seat at someone else&apos;s, and make new friends in person: coffee, park walks, and
              small-group plans. Public places only, 18+.
            </p>
            <div className="hero-rise mt-6 flex w-full min-w-0" style={{ '--i': 3 } as CSSProperties}>
              <PlanTicker />
            </div>
            <div className="hero-rise mt-6 flex flex-wrap items-center gap-x-5 gap-y-3" style={{ '--i': 4 } as CSSProperties}>
              <Link href="/meetups" className="btn-primary min-h-[2.75rem] px-5">See this week&apos;s board</Link>
              <Link href="/meetups/new" className="btn-quiet">+ Post a meetup</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Public places and the weekly reset (sand): the park photo, centered and whole, then 01 / 02 / 03 rows. */}
      <section className="band-sand border-b border-hairline">
        <div className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
          <ScrollReveal>
            <SectionHeading
              eyebrow="Public places · weekly reset"
              title="Out in the open, and fresh every week"
              accent="fresh"
              lead="Meetups happen where anyone can walk in, and the board clears itself as plans finish."
            />
          </ScrollReveal>
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
            <ScrollReveal className="mx-auto w-full max-w-md">
              <Photo
                src="/images/camille/sample-park.webp"
                alt="Camille sitting on the grass in a city park with a mat and a water bottle"
                width={800}
                height={800}
                sizes="(min-width: 768px) 448px, 100vw"
                caption="Camille, our editorial host, on the grass at a city park."
              />
            </ScrollReveal>
            <ScrollReveal variant="lines">
              <ol className="index-rows">
                {PUBLIC_ROWS.map((r, i) => (
                  <li key={r.title} style={{ '--row': i } as CSSProperties}>
                    <span className="index-num">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-ink">{r.title}</h3>
                      <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{r.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link href="/safety" className="link mt-6 inline-block text-sm">Read the safety guide</Link>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 3. This week's board (alabaster): live meetup cards with a 70 ms stagger, then the three city boards. */}
      <section className="band-alabaster border-b border-hairline">
        <div className="mx-auto max-w-[1200px] px-4 py-16 md:px-6 md:py-24">
          <ScrollReveal>
            <SectionHeading
              eyebrow="This week's board"
              title="Meetups with seats still open"
              accent="open"
              lead="Each meetup card reads like a boarding pass: where, when, who is hosting and how many seats are left."
              action={{ href: '/meetups', label: 'All meetups this week' }}
            />
          </ScrollReveal>
          {picked.length === 0 ? (
            <div className="grid gap-6 md:grid-cols-2">
              <ScrollReveal>
                <SampleMeetupCard />
              </ScrollReveal>
              <ScrollReveal delay={70}>
                <OpenSlotCard cityName="your city" first />
              </ScrollReveal>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {picked.map((t, i) => (
                <ScrollReveal key={t.id} delay={i * 70}>
                  <MeetupCard meetup={t} now={now} showCity />
                </ScrollReveal>
              ))}
              {picked.length < 3 && (
                <ScrollReveal delay={picked.length * 70}>
                  <OpenSlotCard cityName="your city" first={false} />
                </ScrollReveal>
              )}
            </div>
          )}

          <div className="mt-16 border-t border-hairline pt-12 md:mt-20 md:pt-16">
            <ScrollReveal>
              <SectionHeading eyebrow="City boards" title="Three cities, one week at a time" accent="week" lead="Each city has its own board, with its own neighborhoods and its own live counts." />
            </ScrollReveal>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {MARKETS.map((m, i) => (
                <ScrollReveal key={m.slug} delay={i * 70}>
                  <CityLoungeCard market={m} counts={counts[m.slug]} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Real casual meetups (white): the park selfie on the left (whole, natural 4:3), copy on the right. */}
      <section className="band-white border-b border-hairline">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:px-6 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <ScrollReveal variant="left">
            <Photo
              src="/images/hero/park-walk.webp"
              alt="Camille and a friend in gym clothes taking a selfie on a tree-lined park path"
              width={1440}
              height={1080}
              sizes="(min-width: 1152px) 540px, (min-width: 1024px) 46vw, 100vw"
              caption="Camille and a friend after a morning walk. Editorial photo, not members."
            />
          </ScrollReveal>
          <ScrollReveal variant="right">
            <p className="eyebrow">Real casual meetups</p>
            <h2 className="heading-editorial mt-3 text-[28px] text-ink md:text-[36px]">
              Two people, one <Accent>morning</Accent> walk
            </h2>
            <p className="mt-5 max-w-[500px] text-[16px] leading-relaxed text-ink-soft">
              This is what a meetup looks like: two people who had never met, a park path at eight in the morning and an iced
              coffee after. No profiles to perfect, no feeds to scroll. Someone posts a plan, someone grabs a seat, and you meet
              where everyone can see you.
            </p>
            <p className="mt-4 max-w-[500px] text-[16px] leading-relaxed text-ink-soft">
              When you meet, you scan each other&apos;s rotating code. That is how the Met IRL count on every host stays honest.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* 5. Small groups, not swiping (sand): copy and index rows on the left, the walking photo on the right. */}
      <section className="band-sand border-b border-hairline">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:px-6 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <ScrollReveal variant="left" className="order-2 lg:order-1">
            <p className="eyebrow">Who it&apos;s for</p>
            <h2 className="heading-editorial mt-3 text-[28px] text-ink md:text-[36px]">
              Small groups, not <Accent>swiping</Accent>
            </h2>
            <p className="mt-5 max-w-[500px] text-[16px] leading-relaxed text-ink-soft">
              Two to six seats, a public place and a time slot. Come for the coffee, stay for the people.
            </p>
            <ol className="index-rows mt-6">
              {WHO_ROWS.map((r, i) => (
                <li key={r.title} style={{ '--row': i } as CSSProperties}>
                  <span className="index-num">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">{r.title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{r.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </ScrollReveal>
          <ScrollReveal variant="right" className="order-1 lg:order-2">
            <Photo
              src="/images/home/walking-park.webp"
              alt="Camille and a friend walking together along a park path"
              width={1200}
              height={1500}
              sizes="(min-width: 1152px) 540px, (min-width: 1024px) 46vw, 100vw"
              caption="A slow walk in the park. Editorial photo, not members."
            />
          </ScrollReveal>
        </div>
      </section>

      {/* 6. Closing band (#172326) with a soft ambient glow: the group cafe photo, whole, and a quiet outlined CTA. */}
      <section className="band-night ambient-glow">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center md:px-6 md:py-28">
          <ScrollReveal>
            <p className="eyebrow">Cebu City · Manila · Phnom Penh</p>
            <h2 className="heading-editorial mx-auto mt-4 max-w-[720px] text-[32px] md:text-[44px]">
              A few new faces at the next <Accent>table</Accent>
            </h2>
            <p className="mx-auto mt-5 max-w-[560px] text-[16px] leading-relaxed text-[#C9D4D5]">
              Public places, small groups and a board that starts over every week. 18+.
            </p>
          </ScrollReveal>
          <ScrollReveal className="mx-auto mt-12 max-w-4xl text-left">
            <Photo
              src="/images/home/group-cafe.webp"
              alt="A small group of friends talking over coffee at a cafe"
              width={1800}
              height={1200}
              sizes="(min-width: 1024px) 896px, 100vw"
              caption="A small group over coffee. Editorial photo, not members."
            />
          </ScrollReveal>
          <div className="mt-10">
            <Link href="/meetups" className="btn-outline-light">Browse this week&apos;s board</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
