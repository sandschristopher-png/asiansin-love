import Link from 'next/link';

/**
 * The one empty state for a board: open on the section surface, a title, one line and one button. No box, hairline,
 * counters or filler rows. `clearHref` turns it into the "nothing matches this filter" version.
 */
export function EmptyBoardPanel({ cityName, ideas, clearHref, tight = false }: { cityName: string | null; ideas?: string; clearHref?: string | null; tight?: boolean }) {
  // The homepage (tight) invites the first post; the full boards keep the plain line.
  const line = tight
    ? 'Be the first to put something on the board. A movie, a walk, dinner, or coworking all count.'
    : 'The board is open. Pick a public place and a day, and start the first one.';
  const filtered = Boolean(clearHref);
  return (
    <div className={tight ? 'pt-2' : 'py-10 md:py-12'}>
      <h3 className="text-[20px] font-semibold text-ink">
        {filtered ? 'No meetups match this filter.' : cityName ? `Nothing posted in ${cityName} just yet.` : 'Nothing posted just yet.'}
      </h3>
      <p className={`mt-2 text-[15px] font-normal leading-[1.6] text-muted ${tight ? '' : 'max-w-[46ch]'}`}>
        {filtered
          ? 'Try another time of day, or see everything on this board.'
          : line}
      </p>
      {!filtered && ideas && <p className={`mt-1 text-[15px] leading-[1.6] text-muted ${tight ? '' : 'max-w-[46ch]'}`}>Easy ideas here: {ideas.charAt(0).toLowerCase() + ideas.slice(1)}.</p>}
      <div className="mt-6">
        {filtered ? (
          <Link href={clearHref!} className="btn-secondary">Show all meetups</Link>
        ) : (
          <Link href="/meetups/new" className="btn-primary">Post the first meetup</Link>
        )}
      </div>
    </div>
  );
}
