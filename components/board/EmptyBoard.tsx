import Link from 'next/link';
import { Coffee } from 'lucide-react';

/**
 * A few meetup cards (or none) should read like an intimate club board, not an empty feed: the open seats on the board
 * are framed by a "your meetup here" slot that invites the first move.
 */
export function OpenSlotCard({ cityName, first }: { cityName: string; first: boolean }) {
  return (
    <div className="surface flex h-full min-h-[260px] flex-col justify-between p-5">
      <div className="space-y-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] bg-white text-accent" aria-hidden>
          <Coffee className="h-4 w-4" />
        </span>
        <h3 className="text-[17px] font-semibold text-ink">{first ? `Be the first meetup in ${cityName} this week` : 'Room for one more meetup'}</h3>
        <p className="text-sm leading-relaxed text-ink-soft">
          Name a public cafe, park, mall or restaurant, pick a day in the next two weeks and a time slot. Small boards fill fast:
          one good meetup card is how a city board starts.
        </p>
      </div>
      <Link href="/meetups/new" className="btn-secondary mt-5 self-start">
        + Post a meetup
      </Link>
    </div>
  );
}

/**
 * Full-width empty state for a board with no meetup cards to show. It spans the whole container instead of sitting alone in the
 * first column of a three-column grid. `clearHref` turns it into the "nothing matches this filter" version.
 */
export function EmptyBoardPanel({ cityName, clearHref }: { cityName: string; clearHref?: string | null }) {
  const filtered = Boolean(clearHref);
  return (
    <div className="card motion-rise px-6 py-12 text-center md:px-10 md:py-16">
      <div className="mx-auto flex max-w-[520px] flex-col items-center gap-3">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] bg-accent-tint text-accent-strong" aria-hidden>
          <Coffee className="h-5 w-5" />
        </span>
        <h2 className="text-[20px] font-semibold leading-snug text-ink md:text-[22px]">
          {filtered ? 'No meetups match this filter yet' : `Be the first meetup in ${cityName} this week`}
        </h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          Name a public cafe, park, mall or restaurant, pick a day in the next two weeks and a time slot. Small boards fill fast:
          one good meetup card is how a city board starts.
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
          <Link href="/meetups/new" className="btn-secondary">
            + Post a meetup
          </Link>
          {filtered && clearHref && (
            <Link href={clearHref} className="btn-quiet">
              Show all meetups
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
