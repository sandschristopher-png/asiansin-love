import Link from 'next/link';

/**
 * The one empty state for a board: a calm, softly tinted card with a title, one line and one button. No counters, no
 * filler cards. `clearHref` turns it into the "nothing matches this filter" version.
 */
export function EmptyBoardPanel({ cityName, clearHref }: { cityName: string; clearHref?: string | null }) {
  const filtered = Boolean(clearHref);
  return (
    <div className="empty-board col-span-full rounded-[28px] px-6 py-12 text-center md:py-14">
      <h3 className="text-[20px] font-semibold tracking-[-0.015em] text-ink">
        {filtered ? 'No meetups match this filter.' : `No meetups posted in ${cityName} yet.`}
      </h3>
      <p className="mx-auto mt-2 max-w-[420px] text-[15px] leading-relaxed text-muted">
        {filtered
          ? 'Try another plan type, or see everything on this board.'
          : 'Grab a coffee, a walk, or a coworking table and open the first seat.'}
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
        {filtered ? (
          <Link href={clearHref!} className="btn-secondary">Show all meetups</Link>
        ) : (
          <Link href="/meetups/new" className="btn-primary">+ Post the first meetup</Link>
        )}
      </div>
    </div>
  );
}
