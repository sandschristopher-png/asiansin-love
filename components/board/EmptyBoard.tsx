import Link from 'next/link';
import { Coffee } from 'lucide-react';

/**
 * A few tables (or none) should read like an intimate club board, not an empty feed: the open seats on the board are
 * framed by a "your table here" slot that invites the first move.
 */
export function OpenSlotCard({ cityName, first }: { cityName: string; first: boolean }) {
  return (
    <div className="surface flex h-full min-h-[260px] flex-col justify-between p-5">
      <div className="space-y-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] bg-white text-accent" aria-hidden>
          <Coffee className="h-4 w-4" />
        </span>
        <h3 className="text-[17px] font-semibold text-ink">{first ? `Be the first table in ${cityName} this week` : 'Room for one more table'}</h3>
        <p className="text-sm leading-relaxed text-ink-soft">
          Pick a public cafe, park or restaurant, a day in the next two weeks and a time slot. Small boards fill fast: one good
          table is how a city board starts.
        </p>
      </div>
      <Link href="/tables/new" className="btn-secondary mt-5 self-start">
        + Open a table
      </Link>
    </div>
  );
}
