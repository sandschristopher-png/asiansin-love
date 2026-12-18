import Link from 'next/link';

/**
 * The one empty state for a board: open on the section surface, a title, one line and one button. No box, hairline,
 * counters or filler rows. `clearHref` turns it into the "nothing matches this filter" version.
 */
export function EmptyBoardPanel({ cityName, clearHref, tight = false }: { cityName: string | null; clearHref?: string | null; tight?: boolean }) {
  const filtered = Boolean(clearHref);
  return (
    <div className={tight ? 'pt-6' : 'py-10 md:py-12'}>
      <h3 className="text-[20px] font-semibold text-ink">
        {filtered ? 'No meetups match this filter.' : cityName ? `No meetups posted in ${cityName} yet.` : 'No meetups posted yet this week.'}
      </h3>
      <p className="mt-2 max-w-[46ch] text-[15px] font-normal leading-[1.6] text-muted">
        {filtered
          ? 'Try another plan type, or see everything on this board.'
          : 'Open the first seat for a movie, a walk, dinner, or coworking.'}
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
