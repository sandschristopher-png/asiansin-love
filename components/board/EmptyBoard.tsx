import Link from 'next/link';

/** The shared frame: open on the section surface, a title, a line or two and one button. Boards and Who is around use it. */
export function EmptyPanel({ title, lines, cta, quiet = false, tight = false }: { title: string; lines: string[]; cta: { href: string; label: string }; quiet?: boolean; tight?: boolean }) {
  return (
    <div className={tight ? 'pt-2' : 'py-10 md:py-12'}>
      <h3 className="text-[20px] font-semibold text-ink">{title}</h3>
      {lines.map((l, i) => (
        <p key={l} className={`${i === 0 ? 'mt-2' : 'mt-1'} text-[15px] font-normal leading-[1.6] text-muted ${tight ? '' : 'max-w-[46ch]'}`}>{l}</p>
      ))}
      <div className="mt-6">
        <Link href={cta.href} className={quiet ? 'btn-secondary' : 'btn-primary'}>{cta.label}</Link>
      </div>
    </div>
  );
}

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
    <EmptyPanel
      tight={tight}
      quiet={filtered}
      title={filtered ? 'No meetups match this filter.' : cityName ? `Nothing posted in ${cityName} just yet.` : 'Nothing posted just yet.'}
      lines={
        filtered
          ? ['Try another time of day, or see everything on this board.']
          : [line, ...(ideas ? [`Easy ideas here: ${ideas.charAt(0).toLowerCase() + ideas.slice(1)}.`] : [])]
      }
      cta={filtered ? { href: clearHref!, label: 'Show all meetups' } : { href: '/meetups/new', label: 'Post the first meetup' }}
    />
  );
}
