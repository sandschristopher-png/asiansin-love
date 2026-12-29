import { T } from '@/components/i18n/T';
import Image from 'next/image';
import Link from 'next/link';
import type { Market } from '@/lib/markets';
import type { BoardCounts } from '@/lib/board/types';
import { plural } from '@/lib/board/format';

/**
 * A city, open on the band: the photo uncropped at its natural ratio in an 8px frame (a 2% zoom on hover, inside the
 * frame), then plain type 12px below it. No card box, background, border or country label. Live cities show their
 * count; every city ends in a plain "Browse {city}" cue, underlined on hover. Photo credits are consolidated in the footer (and linked
 * on /cities). `soft` adds the homepage photo grade (.photo-soft in globals.css).
 */
export function CityLoungeCard({ market, counts, priority = false, soft = false }: { market: Market; counts: BoardCounts; priority?: boolean; soft?: boolean }) {
  return (
    <Link href={`/cities/${market.slug}`} prefetch={true} className="press group flex flex-col gap-3 rounded-[8px]">
      {market.imageSize ? (
        <div className={`photo-ring overflow-hidden rounded-[8px]${soft ? ' photo-soft soft-city' : ''}`}>
          <Image
            src={market.image}
            alt={market.imageAlt}
            width={market.imageSize[0]}
            height={market.imageSize[1]}
            sizes="(min-width: 1024px) 275px, (min-width: 640px) 45vw, 100vw"
            className="photo-matte block h-auto w-full transition-transform duration-[240ms] group-hover:scale-[1.02]"
            quality={80}
            priority={priority}
            draggable={false}
            data-protect-photo
          />
        </div>
      ) : (
        // Neutral placeholder until a real city photo is in public/cities/ (see lib/markets.ts). Typographic, no illustration.
        <div className="flex aspect-[4/3] w-full items-end rounded-[8px] bg-ink/[0.045] p-5" data-city-placeholder>
          <span className="text-[28px] font-semibold leading-none text-ink/30"><T>{market.name}</T></span>
        </div>
      )}
      <div className="space-y-2">
        <h3 className="text-[20px] font-semibold text-ink"><T>{market.name}</T></h3>
        <p className="text-[15px] leading-[1.6] text-ink-soft"><T>{market.blurb}</T></p>
        {counts.tables_open > 0 && (
          <p className="num text-[13px] font-medium text-ink"><T>{`${plural(counts.tables_open, 'meetup', 'meetups')} open this week`}</T></p>
        )}
        <p className="text-[14px] font-medium text-accent-strong underline-offset-4 group-hover:underline">
          <T tr={{ city: market.name }}>{'Browse {city}'}</T>
        </p>
      </div>
    </Link>
  );
}
