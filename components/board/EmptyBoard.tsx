import Link from 'next/link';

/**
 * The one empty state for a board: open on the section surface, one hairline below, a title, one line and one button.
 * No box, counters or filler rows. `clearHref` turns it into the "nothing matches this filter" version.
 */
export function EmptyBoardPanel({ cityName, clearHref }: { cityName: string; clearHref?: string | null }) {
  const filtered = Boolean(clearHref);
  return (
    <div className="ledger-row py-10 md:py-12">
      <h3 className="text-[20px] font-semibold text-ink">
        {filtered ? 'No meetups match this filter.' : `No meetups posted in ${cityName} yet.`}
      </h3>
      <p className="mt-2 max-w-[460px] text-[15px] leading-relaxed text-muted">
        {filtered
          ? 'Try another plan type, or see everything on this board.'
          : 'Grab a coffee, a walk, or a coworking table and open the first seat.'}
      </p>
      <div className="mt-6">
        {filtered ? (
          <Link href={clearHref!} className="btn-secondary">Show all meetups</Link>
        ) : (
          <Link href="/meetups/new" className="btn-primary">+ Post the first meetup</Link>
        )}
      </div>
    </div>
  );
}
