import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Market } from '@/lib/markets';
import type { BoardCounts } from '@/lib/board/types';
import { plural } from '@/lib/board/format';
import { CityPhoto } from '@/components/board/CityPhoto';

/** City Lounge card: a real city photo slot, then name, country, the neighborhood line and the live counts. */
export function CityLoungeCard({ market, counts, priority = false }: { market: Market; counts: BoardCounts; priority?: boolean }) {
  return (
    <Link href={`/cities/${market.slug}`} className="card card-lift group flex h-full flex-col overflow-hidden" style={{ '--city': market.accent } as CSSProperties}>
      <CityPhoto src={market.image} alt={`${market.name}, ${market.country}`} priority={priority} />
      <div className="flex flex-1 flex-col gap-2 border-t border-hairline p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-lg font-semibold tracking-[-0.02em] text-ink">{market.name}</h3>
          <span className="city-tag">{market.country}</span>
        </div>
        <p className="text-sm leading-relaxed text-ink-soft">{market.blurb}</p>
        <p className="num mt-auto pt-2 text-[13px] text-ink">
          <span className="font-semibold">{plural(counts.tables_open, 'meetup', 'meetups')}</span>
          <span className="text-muted"> · </span>
          {plural(counts.people_around, 'person', 'people')} around
        </p>
      </div>
    </Link>
  );
}
