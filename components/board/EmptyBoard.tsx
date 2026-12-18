import Link from 'next/link';

/**
 * The one empty state for a board: a single calm white card with a title, one line and one button. No counters, no
 * filler cards. `clearHref` turns it into the "nothing matches this filter" version, with a quiet link instead.
 */
export function EmptyBoardPanel({ cityName, clearHref }: { cityName: string; clearHref?: string | null }) {
  const filtered = Boolean(clearHref);
  return (
    <div className="col-span-full rounded-[8px] border border-hairline bg-white p-8 text-center md:p-10">
      <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">
        {filtered ? 'No meetups match this filter.' : `No meetups posted in ${cityName} yet.`}
      </h3>
      <p className="mx-auto mt-2 max-w-[420px] text-[14px] leading-relaxed text-muted">
        {filtered
          ? 'Try another plan type, or see everything on this board.'
          : 'Grab a coffee, a walk, or a coworking table and open the first seat.'}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
        {filtered ? (
          <Link href={clearHref!} className="btn-secondary">Show all meetups</Link>
        ) : (
          <Link href="/meetups/new" className="btn-primary px-5">+ Post the first meetup</Link>
        )}
      </div>
    </div>
  );
}
