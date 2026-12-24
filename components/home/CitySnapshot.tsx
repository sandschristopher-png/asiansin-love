import type { Market } from '@/lib/markets';
import { LIMITS } from '@/lib/markets';

/**
 * An open snapshot of a city for its empty homepage board: its usual neighborhoods, a few easy meetup ideas and
 * the board's real window (lib/board/expiry.ts: a meetup can be posted up to LIMITS.bookingDays days ahead and leaves the
 * board when its time slot ends). One 2px sage rule on the left, directly on the surface: no box, fill or shadow, and
 * no sample members or meetups.
 */
export function CitySnapshot({ market }: { market: Market }) {
  const weeks = LIMITS.bookingDays / 7;
  const rows = [
    { term: 'Usual neighborhoods', detail: market.hubs.join(', ').replace(/, ([^,]+)$/, ', and $1') },
    { term: 'Easy ideas', detail: market.ideas },
    { term: 'Board updates', detail: `Meetups are posted up to ${weeks === 2 ? 'two weeks' : `${LIMITS.bookingDays} days`} ahead and clear automatically once they pass.` },
  ];
  return (
    <dl className="space-y-4 border-l-2 border-sage-line pl-6">
      {rows.map((r) => (
        <div key={r.term} className="space-y-1">
          <dt className="text-[14px] font-semibold text-ink">{r.term}</dt>
          <dd className="max-w-[46ch] text-[15px] leading-[1.6] text-muted">{r.detail}</dd>
        </div>
      ))}
    </dl>
  );
}
