import type { Metadata } from 'next';
import Link from 'next/link';
import { TableCard } from '@/components/board/TableCard';
import { EmptyBoardPanel, OpenSlotCard } from '@/components/board/EmptyBoard';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { plural } from '@/lib/board/format';
import { CHIPS, MARKETS, isChip, isCitySlug } from '@/lib/markets';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Open tables this week',
  description: 'Coffee meetups and small-group hangouts open this week in Cebu City, Manila and Phnom Penh. Public venues, daytime and early evening slots, 2 to 6 seats.',
  alternates: { canonical: 'https://meetin.asia/tables' },
};

type Props = { searchParams: Promise<{ city?: string; intent?: string }> };

export default async function TablesPage({ searchParams }: Props) {
  const { city: rawCity, intent: rawIntent } = await searchParams;
  const city = isCitySlug(rawCity) ? rawCity : null;
  const intent = isChip(rawIntent) ? rawIntent : null;
  const all = await getBoard(city, 120);
  const tables = intent ? all.filter((t) => t.intent_tag === intent) : all;
  const now = new Date();
  const href = (c: string | null, i: string | null) => {
    const q = new URLSearchParams();
    if (c) q.set('city', c);
    if (i) q.set('intent', i);
    const s = q.toString();
    return `/tables${s ? `?${s}` : ''}`;
  };
  const cityLabel = city ? MARKETS.find((m) => m.slug === city)?.name : null;

  return (
    <>
      {previewFixturesOn() && <PreviewNotice />}
      <section className="border-b border-hairline">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 py-10 md:flex-row md:items-end md:justify-between md:px-6 md:py-12">
          <div className="space-y-2">
            <p className="mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-strong">This week | all cities</p>
            <h1 className="text-[34px] font-bold leading-tight tracking-[-0.03em] md:text-[44px]">Open tables</h1>
            <p className="max-w-[560px] text-[15px] leading-relaxed text-ink-soft">
              <span className="mono font-semibold text-ink">{plural(all.length, 'table', 'tables')}</span> open{cityLabel ? ` in ${cityLabel}` : ''}. Every
              table meets at a listed public venue and leaves the board when its slot ends.
            </p>
          </div>
          <Link href="/tables/new" className="btn-primary self-start md:self-auto">+ Open a table</Link>
        </div>
      </section>
      <div className="border-b border-hairline bg-mist">
        <div className="mx-auto flex max-w-[1200px] gap-2 overflow-x-auto px-4 py-3 md:flex-wrap md:px-6" role="navigation" aria-label="Filter tables">
          <Link href={href(null, intent)} className="chip" data-active={!city}>All cities</Link>
          {MARKETS.map((m) => (
            <Link key={m.slug} href={href(m.slug, intent)} className="chip" data-active={city === m.slug}>{m.name}</Link>
          ))}
          <span className="mx-1 hidden w-px self-stretch bg-hairline-strong md:block" aria-hidden />
          {CHIPS.map((c) => (
            <Link key={c.key} href={href(city, intent === c.key ? null : c.key)} className="chip" data-active={intent === c.key}>{c.label}</Link>
          ))}
        </div>
      </div>
      <section className="mx-auto max-w-[1200px] px-4 py-12 md:px-6 md:py-16">
        {tables.length === 0 ? (
          <EmptyBoardPanel key={`${city ?? 'all'}-${intent ?? 'any'}`} cityName={cityLabel ?? 'your city'} clearHref={all.length > 0 ? href(city, null) : null} />
        ) : (
          <div key={`${city ?? 'all'}-${intent ?? 'any'}`} className="motion-stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((t) => (
              <TableCard key={t.id} table={t} now={now} showCity={!city} />
            ))}
            {tables.length < 3 && <OpenSlotCard cityName={cityLabel ?? 'your city'} first={false} />}
          </div>
        )}
      </section>
    </>
  );
}
