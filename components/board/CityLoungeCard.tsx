import Image from 'next/image';
import Link from 'next/link';
import type { Market } from '@/lib/markets';
import type { BoardCounts } from '@/lib/board/types';
import { plural } from '@/lib/board/format';

/**
 * A city, open on the surface: the photo uncropped at its natural ratio in an 8px frame with one uniform matte grade,
 * then plain type underneath. No card box, hover lift or zoom.
 */
export function CityLoungeCard({ market, counts, priority = false }: { market: Market; counts: BoardCounts; priority?: boolean }) {
  return (
    <Link href={`/cities/${market.slug}`} className="group flex flex-col gap-4 rounded-[8px]">
      {market.imageSize ? (
        <Image
          src={market.image}
          alt={market.imageAlt}
          width={market.imageSize[0]}
          height={market.imageSize[1]}
          sizes="(min-width: 1024px) 352px, (min-width: 640px) 45vw, 100vw"
          className="photo-matte block h-auto w-full rounded-[8px]"
          priority={priority}
        />
      ) : (
        // Neutral placeholder until a real city photo is in public/cities/ (see lib/markets.ts). Typographic, no illustration.
        <div className="flex aspect-[4/3] w-full items-end rounded-[8px] bg-accent-tint p-5" data-city-placeholder>
          <span className="font-accent text-[28px] italic leading-none text-ink/30">{market.name}</span>
        </div>
      )}
      <div className="space-y-2">
        <p className="meta text-steel">{market.country}</p>
        <h3 className="text-[20px] font-semibold text-ink underline-offset-4 group-hover:underline">{market.name}</h3>
        <p className="text-sm leading-relaxed text-ink-soft">{market.blurb}</p>
        <p className="num text-[13px] font-medium text-ink">
          {counts.tables_open > 0 ? `${plural(counts.tables_open, 'meetup', 'meetups')} open this week` : 'Be the first to post this week'}
        </p>
        {market.imageCredit && (
          <p className="text-[11px] leading-snug text-muted">
            Photo: {market.imageCredit.author}, {market.imageCredit.license}
          </p>
        )}
      </div>
    </Link>
  );
}
