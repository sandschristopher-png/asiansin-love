import Link from 'next/link';
import type { BoardTable } from '@/lib/board/types';
import { fmtDate, seatsOpen, slotTimes } from '@/lib/board/format';
import { cityName } from '@/lib/markets';

/**
 * One open ledger row on the board, directly on the section surface (render it inside a <ul>):
 *   1. Plain tracked metadata: city, day and time slot, separated by middle dots.
 *   2. The plan, then who hosts it and the public place.
 *   3. Open spots and one underlined action.
 * No card box, avatar, badge or icon: one bottom hairline separates the rows. Full details live on the meetup page.
 */
export function MeetupCard({ meetup, showCity = true }: { meetup: BoardTable; now?: Date; showCity?: boolean }) {
  const open = seatsOpen(meetup);
  const meta = [showCity ? cityName(meetup.city) : null, fmtDate(meetup.event_date), slotTimes(meetup.time_slot)].filter(Boolean);
  return (
    <li className="ledger-row">
      <Link
        href={`/meetups/${meetup.id}`}
        className="group grid gap-x-10 gap-y-3 rounded-[6px] py-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:py-7"
      >
        <span className="min-w-0 space-y-2">
          <span className="meta block text-ink-soft">{meta.join(' · ')}</span>
          <span className="block text-[19px] font-semibold leading-snug tracking-[-0.015em] text-ink md:text-[21px]">{meetup.title}</span>
          <span className="block text-[14px] text-muted">
            Hosted by <span className="font-medium text-ink">{meetup.host_first_name}</span> · {meetup.place}
          </span>
        </span>
        <span className="flex items-center gap-6 md:justify-end">
          <span className="meta num text-ink-soft">{open === 0 ? 'Full' : `${open} ${open === 1 ? 'spot' : 'spots'} open`}</span>
          <span className="text-[14px] font-semibold text-accent-strong underline decoration-1 underline-offset-4 transition-colors group-hover:text-ink">
            {open === 0 ? 'View details' : 'Request a seat'}
          </span>
        </span>
      </Link>
    </li>
  );
}
