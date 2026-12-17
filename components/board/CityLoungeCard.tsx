import Image from 'next/image';
import Link from 'next/link';
import type { Market } from '@/lib/markets';
import type { BoardCounts } from '@/lib/board/types';
import { plural } from '@/lib/board/format';

/** City Lounge card: Camille city slot photo, name, one line and the live counts. */
export function CityLoungeCard({ market, counts, priority = false }: { market: Market; counts: BoardCounts; priority?: boolean }) {
  return (
    <Link href={`/cities/${market.slug}`} className="card card-lift group flex flex-col overflow-hidden focus-visible:outline-none focus-visible:[box-shadow:var(--glow-focus)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-accent-tint">
        <Image src={market.image} alt={`${market.name} city board`} fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 100vw" className="object-cover" priority={priority} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-lg font-semibold text-ink">{market.name}</h3>
          <span className="text-xs text-muted">{market.country}</span>
        </div>
        <p className="text-sm leading-relaxed text-ink-soft">{market.blurb}</p>
        <p className="mono mt-auto flex items-center gap-2 pt-2 text-[13px] text-ink">
          <span className="live-dot" aria-hidden />
          {plural(counts.tables_open, 'table', 'tables')} | {plural(counts.people_around, 'person', 'people')} around
        </p>
      </div>
    </Link>
  );
}
