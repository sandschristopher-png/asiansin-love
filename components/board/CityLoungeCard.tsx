import Image from 'next/image';
import Link from 'next/link';
import type { Market } from '@/lib/markets';
import type { BoardCounts } from '@/lib/board/types';
import { plural } from '@/lib/board/format';

/**
 * A city, open on the band: the photo uncropped at its natural ratio in an 8px frame (a 2% zoom on hover, inside the
 * frame), then plain type 12px below it. No card box, background, border or country label. Live cities show their
 * count; every city ends in an underlined "Browse {city}" cue. Photo credits are consolidated in the footer (and linked
 * on /cities).
 */
export function CityLoungeCard({ market, counts, priority = false }: { market: Market; counts: BoardCounts; priority?: boolean }) {
  return (
    <Link href={`/cities/${market.slug}`} prefetch={true} className="group flex flex-col gap-3 rounded-[8px]">
      {market.imageSize ? (
        <div className="photo-ring overflow-hidden rounded-[8px]">
          <Image
            src={market.image}
            alt={market.imageAlt}
            width={market.imageSize[0]}
            height={market.imageSize[1]}
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 100vw"
            className="photo-matte block h-auto w-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
            quality={95}
            priority={priority}
            draggable={false}
            data-protect-photo
          />
        </div>
      ) : (
        // Neutral placeholder until a real city photo is in public/cities/ (see lib/markets.ts). Typographic, no illustration.
        <div className="flex aspect-[4/3] w-full items-end rounded-[8px] bg-[#0D1B1E]/[0.045] p-5" data-city-placeholder>
          <span className="text-[28px] font-semibold leading-none text-ink/30">{market.name}</span>
        </div>
      )}
      <div className="space-y-2">
        <h3 className="text-[20px] font-semibold text-ink">{market.name}</h3>
        <p className="text-[15px] leading-[1.6] text-ink-soft">{market.blurb}</p>
        {counts.tables_open > 0 && (
          <p className="num text-[13px] font-medium text-ink">{plural(counts.tables_open, 'meetup', 'meetups')} open this week</p>
        )}
        <p className="text-[14px] font-semibold text-accent-strong underline decoration-[1.5px] underline-offset-[5px] group-hover:text-ink">
          Browse {market.name}
        </p>
      </div>
    </Link>
  );
}
