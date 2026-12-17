import Image from 'next/image';
import Link from 'next/link';
import { MapPin, ShieldCheck, QrCode } from 'lucide-react';
import { SearchBox } from '@/components/site/SearchBox';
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
      {/* Open-margin hero: the headline and search sit in clear space in the centre, with four editorial photos staggered
          along the outer left and right edges from lg up (flat 1px hairline frames, 8px corners, no rotation, no shadow).
          Below lg the side columns are hidden and three of the photos sit in one tidy row under the search. Portraits
          use object-top so no head is clipped. */}
      <section className="relative overflow-hidden border-b border-hairline">
        <div className="mx-auto grid max-w-[1360px] gap-10 px-4 py-12 md:px-6 md:py-16 lg:grid-cols-[minmax(0,180px)_minmax(0,1fr)_minmax(0,180px)] lg:items-center lg:gap-10 lg:py-20 xl:grid-cols-[minmax(0,250px)_minmax(0,1fr)_minmax(0,250px)] xl:gap-12">
          <div className="hidden lg:flex lg:flex-col lg:gap-6 lg:self-start" aria-hidden>
            <HeroPhoto src="/images/camille/host-card.webp" ratio="aspect-[4/5]" position="object-top" priority />
            <HeroPhoto src="/images/camille/sample-matcha.webp" ratio="aspect-square" position="object-top" className="ml-auto w-[76%]" />
          </div>

          <div className="mx-auto flex w-full max-w-[680px] flex-col items-center text-center">
            <p className="num mb-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-strong">Cebu City | Manila | Phnom Penh</p>
            <h1 className="text-[34px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink sm:text-[42px] md:text-[48px] lg:text-[40px] xl:text-[50px]">
              Meet real people over{' '}
              <span className="whitespace-nowrap"><span className="font-accent text-[1.08em] font-normal italic tracking-[-0.01em] text-accent-strong">coffee</span>.</span>
              <br />
              Boards reset every week.
            </h1>
            <p className="mt-5 max-w-[520px] text-[16px] leading-relaxed text-ink-soft md:text-[18px]">
              Post a meetup at a public place, grab a seat at someone else&apos;s, and check in together when you meet. Small
              groups, daytime plans, 18+.
            </p>
            <div className="card mt-8 w-full max-w-[540px] p-3 text-left">
              <SearchBox id="hero-search" size="lg" placeholder="Search a city" />
              <div className="mt-3 flex flex-wrap gap-2">
                {MARKETS.map((m) => (
                  <Link key={m.slug} href={`/cities/${m.slug}`} className="chip">
                    {m.name}
                  </Link>
                ))}
              </div>
            </div>
            <div className="mt-8 grid w-full max-w-[540px] grid-cols-3 gap-3 lg:hidden" aria-hidden>
              <HeroPhoto src="/images/camille/host-card.webp" ratio="aspect-[4/5]" position="object-top" priority />
              <HeroPhoto src="/images/camille/hero.webp" ratio="aspect-[4/5]" position="object-[72%_20%]" />
              <HeroPhoto src="/images/camille/sample-park.webp" ratio="aspect-[4/5]" position="object-top" />
            </div>
            <p className="mt-5 text-xs text-muted">Photos: Camille, our editorial host, not a member.</p>
          </div>

          <div className="hidden lg:flex lg:flex-col lg:gap-6 lg:self-start lg:pt-16" aria-hidden>
            <HeroPhoto src="/images/camille/hero.webp" ratio="aspect-[3/2]" position="object-[72%_22%]" />
            <HeroPhoto src="/images/camille/sample-park.webp" ratio="aspect-[4/5]" position="object-top" className="w-[82%]" />
          </div>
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
          <SectionHeading eyebrow="This week's board" title="Meetups with seats left" lead="Each meetup card is a boarding pass: where, when, who is hosting and how many seats are open." action={{ href: '/meetups', label: "See this week's board", primary: true }} />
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

/** One framed editorial photo in the hero: 1px hairline, 8px corners, no shadow, no rotation. Decorative (the copy carries
 * the message), so the alt text is empty and the column is aria-hidden. */
function HeroPhoto({ src, ratio, position, className = 'w-full', priority = false }: { src: string; ratio: string; position: string; className?: string; priority?: boolean }) {
  return (
    <div className={`relative overflow-hidden rounded-[8px] border border-hairline bg-mist ${ratio} ${className}`}>
      <Image src={src} alt="" fill priority={priority} sizes="(min-width: 1024px) 250px, 180px" className={`object-cover ${position}`} />
    </div>
  );
}
