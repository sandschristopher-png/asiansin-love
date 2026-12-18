import Image from 'next/image';
import Link from 'next/link';
import type { Market } from '@/lib/markets';
import type { BoardCounts } from '@/lib/board/types';
import { plural } from '@/lib/board/format';

/** City Lounge card: the city photo at its natural ratio (or a neutral placeholder), name, one line and the live counts. */
export function CityLoungeCard({ market, counts, priority = false }: { market: Market; counts: BoardCounts; priority?: boolean }) {
  return (
    <Link href={`/cities/${market.slug}`} className="card card-lift group flex flex-col overflow-hidden">
      {market.imageSize ? (
        <div className="photo-zoom overflow-hidden border-b border-hairline bg-mist">
          <Image
            src={market.image}
            alt={market.imageAlt}
            width={market.imageSize[0]}
            height={market.imageSize[1]}
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 100vw"
            className="block h-auto w-full"
            priority={priority}
          />
        </div>
      ) : (
        // Neutral placeholder until a real city photo is in public/cities/ (see lib/markets.ts). Typographic, no illustration.
        <div className="flex aspect-[4/3] w-full items-end border-b border-hairline bg-[#EEF0EE] p-5" data-city-placeholder>
          <span className="font-accent text-[28px] italic leading-none text-ink/25">{market.name}</span>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4 md:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-lg font-semibold text-ink">{market.name}</h3>
          <span className="text-xs text-muted">{market.country}</span>
        </div>
        <p className="text-sm leading-relaxed text-ink-soft">{market.blurb}</p>
        {market.imageCredit && (
          <p className="text-[11px] leading-snug text-muted">
            Photo: {market.imageCredit.author}, {market.imageCredit.license}
          </p>
        )}
        <p className="num mt-auto pt-2 text-[13px] text-ink">
          {counts.tables_open > 0 ? `${plural(counts.tables_open, 'meetup', 'meetups')} open this week` : 'Be the first to post this week'}
        </p>
      </div>
    </Link>
  );
}
