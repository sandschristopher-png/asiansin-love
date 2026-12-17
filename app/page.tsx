import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Compass, MapPin, ShieldCheck, QrCode, Sun, Users } from 'lucide-react';
import { PlanTicker } from '@/components/home/PlanTicker';
import { SectionHeading, PreviewNotice } from '@/components/site/SectionHeading';
import { CityLoungeCard } from '@/components/board/CityLoungeCard';
import { MeetupCard } from '@/components/board/MeetupCard';
import { SampleMeetupCard } from '@/components/board/SampleMeetupCard';
import { EmptyBoardPanel, OpenSlotCard } from '@/components/board/EmptyBoard';
import { getAllCounts, getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MARKETS } from '@/lib/markets';

export const dynamic = 'force-dynamic';

const STEPS = [
  {
    icon: MapPin,
    title: 'Public places only',
    body: 'Every meetup card names a public cafe, park, mall or restaurant. No home addresses, no condos, no hotel rooms.',
  },
  {
    icon: ShieldCheck,
    title: 'Details stay masked',
    body: 'No numbers, handles or links on the board. A thread opens only after someone accepts, and contact details stay masked there too.',
  },
  {
    icon: QrCode,
    title: 'Met IRL, not selfie walls',
    body: "When you meet, you scan each other's rotating code. Each real meetup adds to a permanent Met IRL count that nobody can buy.",
  },
];

const WHO = [
  {
    icon: Compass,
    title: 'New in town',
    body: 'Moved for work or school and starting from zero? Join a coffee or a walk and meet people who already know the city.',
  },
  {
    icon: Users,
    title: 'Locals who want a wider circle',
    body: 'Your friends are busy or moved away. Post a plan for Saturday and see who else is free.',
  },
  {
    icon: Sun,
    title: 'Here for a few weeks or a few years',
    body: 'Find people for a run, a museum trip or a Friday movie. Small groups, daytime plans, 18+.',
  },
];

export default async function Home() {
  const now = new Date();
  const [counts, tables] = await Promise.all([getAllCounts(), getBoard(null, 12)]);
  // One meetup per city first, so the homepage shows the spread of the three boards.
  const picked = [
    ...MARKETS.map((m) => tables.find((t) => t.city === m.slug)).filter((t): t is NonNullable<typeof t> => Boolean(t)),
    ...tables,
  ].filter((t, i, all) => all.findIndex((x) => x.id === t.id) === i).slice(0, 3);

  return (
    <>
      {previewFixturesOn() && <PreviewNotice />}

      {/* Hero */}
      {/* Hero: a structured two-column split. Left, what Meet in Asia is in two seconds; right, three real photos in one
          tight grid (a tall cafe anchor beside two stacked 4:3 frames). The text stack and the three frames settle up once
          on load with a 70 ms stagger; nothing moves on scroll. */}
      <section className="border-b border-hairline">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:px-6 md:py-16 lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:items-center lg:gap-12 lg:py-20">
          <div className="hero-rise flex min-w-0 flex-col items-start" style={{ '--i': 0 } as CSSProperties}>
            <p className="num mb-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-strong">Cebu City · Manila · Phnom Penh</p>
            <h1 className="text-[34px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink sm:text-[42px] lg:text-[34px] xl:text-[40px]">
              Meet new friends over{' '}
              <span className="whitespace-nowrap"><span className="font-accent text-[1.08em] font-normal italic tracking-[-0.01em] text-accent-strong">coffee</span>.</span>
              <br />
              Boards reset every week.
            </h1>
            <p className="mt-5 max-w-[520px] text-[16px] leading-relaxed text-ink-soft md:text-[18px]">
              Post a public meetup, grab a seat at someone else&apos;s, and meet new friends in person. Small groups, public plans, 18+.
            </p>
            <div className="mt-6 flex w-full min-w-0">
              <PlanTicker />
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link href="/meetups" className="btn-primary">See this week&apos;s board</Link>
              <Link href="/meetups/new" className="btn-quiet">+ Post a meetup</Link>
            </div>
          </div>

          <figure className="min-w-0">
            <div className="grid grid-cols-2 gap-2.5 lg:gap-3">
              <HeroFrame
                i={1}
                src="/images/camille/hero.webp"
                alt="Camille, our editorial host, with an iced coffee at an outdoor cafe table"
                className="col-span-2 aspect-[4/3] lg:col-span-1 lg:row-span-2 lg:aspect-auto lg:h-full"
                position="object-[94%_0%]"
                sizes="(min-width: 1024px) 280px, 100vw"
                priority
              />
              <HeroFrame
                i={2}
                src="/images/hero/park-walk.webp"
                alt="Camille and a friend taking a selfie on a tree-lined park path"
                className="aspect-[4/3]"
                position="object-top"
                sizes="(min-width: 1024px) 280px, 50vw"
              />
              <HeroFrame
                i={3}
                src="/images/camille/sample-park.webp"
                alt="Camille sitting on the grass in a city park"
                className="aspect-[4/3]"
                position="object-top"
                sizes="(min-width: 1024px) 280px, 50vw"
              />
            </div>
            <figcaption className="mt-3 text-xs text-muted">Photos: Camille, our editorial host. No one pictured is a member.</figcaption>
          </figure>
        </div>
      </section>

      {/* Who it's for */}
      <section className="border-b border-hairline">
        <div className="mx-auto max-w-[1200px] px-4 py-16 md:px-6 md:py-24">
          <SectionHeading eyebrow="Who it's for" title="Anyone who wants more friends in their city" lead="Small plans with people nearby, at places anyone can walk into. Come for the coffee, stay for the people." />
          <ul className="grid gap-4 md:grid-cols-3">
            {WHO.map((w) => (
              <li key={w.title} className="card flex gap-4 p-5">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-[6px] bg-accent-tint">
                  <w.icon aria-hidden className="h-4 w-4 text-accent-strong" />
                </span>
                <div className="space-y-1">
                  <h3 className="text-[16px] font-semibold text-ink">{w.title}</h3>
                  <p className="text-sm leading-relaxed text-ink-soft">{w.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* City lounges */}
      <section className="mx-auto max-w-[1200px] px-4 py-16 md:px-6 md:py-24">
        <SectionHeading eyebrow="City lounges" title="Three boards, one week at a time" lead="Each city has its own board. Meetups drop off when their time slot ends, and Intro Cards stay up for seven days unless you tap Still around." />
        <div className="motion-stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {MARKETS.map((m, i) => (
            <CityLoungeCard key={m.slug} market={m} counts={counts[m.slug]} priority={i === 0} />
          ))}
        </div>
      </section>

      {/* This week's meetups */}
      <section className="border-t border-hairline">
        <div className="mx-auto max-w-[1200px] px-4 py-16 md:px-6 md:py-24">
          <SectionHeading eyebrow="This week's board" title="Meetups with seats left" lead="Each meetup card is a boarding pass: where, when, who is hosting and how many seats are open." action={{ href: '/meetups', label: 'All meetups this week' }} />
          {picked.length === 0 ? (
            <EmptyBoardPanel cityName="your city" />
          ) : (
            <div className="motion-stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {picked.map((t) => (
                <MeetupCard key={t.id} meetup={t} now={now} showCity />
              ))}
              {picked.length < 3 && <OpenSlotCard cityName="your city" first={false} />}
            </div>
          )}
        </div>
      </section>

      {/* How it stays clean */}
      <section className="border-t border-hairline bg-mist">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-16 md:grid-cols-[minmax(0,380px)_minmax(0,1fr)] md:items-center md:gap-16 md:px-6 md:py-24">
          <div className="order-2 md:order-1">
            <SampleMeetupCard />
          </div>
          <div className="order-1 md:order-2">
            <SectionHeading eyebrow="How it stays clean" title="Small, public and accountable by design" />
            <ol className="grid gap-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="card flex gap-4 p-5">
                  <span className="num flex h-9 w-9 flex-none items-center justify-center rounded-[6px] bg-accent-tint text-sm font-semibold text-accent-strong">
                    {i + 1}
                  </span>
                  <div className="space-y-1">
                    <h3 className="flex items-center gap-2 text-[16px] font-semibold text-ink">
                      <s.icon aria-hidden className="h-4 w-4 text-accent" />
                      {s.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-soft">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/safety" className="link mt-5 inline-block text-sm">Read the safety guide</Link>
          </div>
        </div>
      </section>
    </>
  );
}

/** One hero photo frame: 1px hairline, 8px corners, object-cover, no shadow, no tilt. `i` sets its place in the
 * entrance stagger (the text stack is 0). The grid cell sets the size. */
function HeroFrame({ src, alt, className, position, sizes, i, priority = false }: { src: string; alt: string; className: string; position: string; sizes: string; i: number; priority?: boolean }) {
  return (
    <div className={`hero-rise relative overflow-hidden rounded-[8px] border border-hairline bg-mist ${className}`} style={{ '--i': i } as CSSProperties}>
      <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={`object-cover ${position}`} />
    </div>
  );
}
