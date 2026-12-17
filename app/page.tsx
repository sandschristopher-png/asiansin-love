import Image from 'next/image';
import Link from 'next/link';
import { MapPin, ShieldCheck, QrCode } from 'lucide-react';
import { SearchBox } from '@/components/site/SearchBox';
import { SectionHeading, PreviewNotice } from '@/components/site/SectionHeading';
import { CityLoungeCard } from '@/components/board/CityLoungeCard';
import { TableCard } from '@/components/board/TableCard';
import { OpenSlotCard } from '@/components/board/EmptyBoard';
import { MapPreview } from '@/components/map/MapPreview';
import { getAllCounts, getBoard, getSpots } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MARKETS } from '@/lib/markets';

export const dynamic = 'force-dynamic';

const STEPS = [
  {
    icon: MapPin,
    title: 'Public places only',
    body: 'Every table is pinned to a public cafe, park or restaurant from the Spot Map. No home addresses, no hotel lobbies.',
  },
  {
    icon: ShieldCheck,
    title: 'Details stay masked',
    body: 'No numbers, handles or links on the board. A thread opens only after someone accepts, and contact details stay masked there too.',
  },
  {
    icon: QrCode,
    title: 'Met IRL, not selfie walls',
    body: "At the table you scan each other's rotating code. Each real meetup adds to a permanent Met IRL count that nobody can buy.",
  },
];

export default async function Home() {
  const now = new Date();
  const [counts, tables, spots] = await Promise.all([getAllCounts(), getBoard(null, 12), getSpots('cebu-city')]);
  // One table per city first, so the homepage shows the spread of the three boards.
  const picked = [
    ...MARKETS.map((m) => tables.find((t) => t.city === m.slug)).filter((t): t is NonNullable<typeof t> => Boolean(t)),
    ...tables,
  ].filter((t, i, all) => all.findIndex((x) => x.id === t.id) === i).slice(0, 3);
  const cebuTables = tables.filter((t) => t.city === 'cebu-city');

  return (
    <>
      {previewFixturesOn() && <PreviewNotice />}

      {/* Hero */}
      {/* Phones: the photo is its own band (Camille's face stays clear) and the copy stacks below it on charcoal.
          From md up the copy overlays the photo. The 65/45/60 scrim covers the photo at every size. */}
      <section className="relative isolate overflow-hidden bg-ink">
        <div className="relative h-[260px] sm:h-[340px] md:absolute md:inset-0 md:-z-10 md:h-auto" aria-hidden>
          <Image src="/images/camille/hero.webp" alt="" fill priority sizes="100vw" className="object-cover object-[72%_28%] md:object-[72%_center]" />
          <div className="hero-scrim absolute inset-0" />
        </div>
        <div className="mx-auto flex max-w-[1200px] flex-col justify-end px-4 pb-12 pt-6 md:min-h-[640px] md:px-6 md:pb-20 md:pt-24">
          <p className="mono mb-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/85">Cebu City | Manila | Phnom Penh</p>
          <h1 className="max-w-[760px] text-[34px] font-bold leading-[1.1] tracking-[-0.03em] text-white md:text-[56px]">
            Meet real people over coffee.
            <br />
            Boards reset every week.
          </h1>
          <p className="mt-4 max-w-[560px] text-[16px] leading-relaxed text-white/90 md:text-[18px]">
            Open a table at a public spot, grab a seat at someone else&apos;s, and check in together when you meet. Small groups,
            daytime plans, 18+.
          </p>
          <div className="mt-7 w-full max-w-[560px] rounded-[8px] bg-white p-3">
            <SearchBox id="hero-search" size="lg" placeholder="Search Cebu City, Manila, Phnom Penh or a spot" />
            <div className="mt-3 flex flex-wrap gap-2">
              {MARKETS.map((m) => (
                <Link key={m.slug} href={`/cities/${m.slug}`} className="chip">
                  {m.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* City lounges */}
      <section className="mx-auto max-w-[1200px] px-4 py-14 md:px-6 md:py-20">
        <SectionHeading eyebrow="City lounges" title="Three boards, one week at a time" lead="Each city has its own board. Tables drop off when their time slot ends, and Intro Cards stay up for seven days unless you tap Still around." />
        <div className="motion-stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MARKETS.map((m, i) => (
            <CityLoungeCard key={m.slug} market={m} counts={counts[m.slug]} priority={i === 0} />
          ))}
        </div>
      </section>

      {/* Live tables */}
      <section className="border-y border-hairline bg-white">
        <div className="mx-auto max-w-[1200px] px-4 py-14 md:px-6 md:py-20">
          <SectionHeading eyebrow="Open this week" title="Tables with seats left" lead="Each table is a boarding pass: where, when, who is hosting and how many seats are open." action={{ href: '/tables', label: 'See all tables' }} />
          <div className="motion-stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {picked.map((t) => (
              <TableCard key={t.id} table={t} now={now} showCity />
            ))}
            {picked.length < 3 && <OpenSlotCard cityName="your city" first={picked.length === 0} />}
          </div>
        </div>
      </section>

      {/* Spot Map split */}
      <section className="mx-auto grid max-w-[1200px] items-center gap-8 px-4 py-14 md:grid-cols-2 md:px-6 md:py-20">
        <div className="space-y-4">
          <p className="mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-strong">Spot map</p>
          <h2 className="text-[26px] font-semibold leading-tight md:text-[30px]">Only places you would happily meet a stranger</h2>
          <p className="text-[15px] leading-relaxed text-ink-soft">
            Tables can only be pinned to listed public cafes, parks and restaurants: busy, daytime friendly, easy to leave. Browse
            them by district before you pick a seat.
          </p>
          <ul className="grid gap-2 text-sm text-ink">
            <li className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-[6px] bg-accent" aria-hidden /> Public spot</li>
            <li className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-[6px] bg-accent-strong" aria-hidden /> Table open this week</li>
          </ul>
          <Link href="/map" className="btn-primary">Open the Spot Map</Link>
        </div>
        <Link href="/map?city=cebu-city" className="card block overflow-hidden focus-visible:outline-none focus-visible:[box-shadow:var(--glow-focus)]">
          <MapPreview spots={spots} tables={cebuTables} title="Spot Map preview for Cebu City" />
          <div className="flex items-center justify-between border-t border-hairline bg-mist px-4 py-2.5">
            <span className="text-sm font-semibold text-ink">Cebu City</span>
            <span className="mono text-[13px] text-ink">{spots.length} spots</span>
          </div>
        </Link>
      </section>

      {/* How it stays clean */}
      <section className="border-t border-hairline bg-mist">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-14 md:grid-cols-[360px_1fr] md:px-6 md:py-20">
          <figure className="card overflow-hidden">
            <div className="relative aspect-[4/5] bg-accent-tint">
              <Image src="/images/camille/host-card.webp" alt="Camille, Meet in Asia host" fill sizes="(min-width: 768px) 360px, 100vw" className="object-cover" />
            </div>
            <figcaption className="p-4 text-sm leading-relaxed text-ink-soft">
              <span className="font-semibold text-ink">Camille, your host.</span> She writes the city guides and keeps the
              boards tidy. She is our editor, not a member.
            </figcaption>
          </figure>
          <div>
            <SectionHeading eyebrow="How it stays clean" title="Small, public and accountable by design" />
            <ol className="grid gap-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="card flex gap-4 p-5">
                  <span className="mono flex h-9 w-9 flex-none items-center justify-center rounded-[6px] bg-accent-tint text-sm font-semibold text-accent-strong">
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
