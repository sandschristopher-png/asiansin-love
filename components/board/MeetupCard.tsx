import Image from 'next/image';
import Link from 'next/link';
import type { BoardTable } from '@/lib/board/types';
import { fmtDate, seatsOpen, slotTimes } from '@/lib/board/format';
import { cityName } from '@/lib/markets';

/**
 * A people-first meetup card, soft and calm:
 *   1. The host: a round portrait (object-cover object-top) or, until host photos are public, a soft mint initial,
 *      with the first name and the place.
 *   2. What they are looking for: the plan, up to two lines.
 *   3. When: day and start time.
 *   4. Open spots and one action.
 * No icons, tags, counters or codes: the full details live on the meetup page.
 */
export function MeetupCard({ meetup, showCity = false }: { meetup: BoardTable; now?: Date; showCity?: boolean }) {
  const open = seatsOpen(meetup);
  const start = slotTimes(meetup.time_slot).split(' ')[0];
  const where = showCity ? `${meetup.place}, ${cityName(meetup.city)}` : meetup.place;
  return (
    <Link href={`/meetups/${meetup.id}`} className="meetup-card card card-lift group flex h-full flex-col gap-5 p-6">
      <div className="flex items-center gap-4">
        {meetup.host_photo ? (
          <Image
            src={meetup.host_photo}
            alt=""
            width={56}
            height={56}
            unoptimized
            className="h-14 w-14 flex-none rounded-full object-cover object-top"
          />
        ) : (
          <span aria-hidden className="host-avatar flex h-14 w-14 flex-none items-center justify-center rounded-full text-[20px] font-semibold">
            {meetup.host_first_name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold text-ink">{meetup.host_first_name}</span>
          <span className="block truncate text-[13px] text-muted">{where}</span>
        </span>
      </div>
      <h3 className="line-clamp-2 text-[18px] font-semibold leading-snug tracking-[-0.01em] text-ink">{meetup.title}</h3>
      <p className="num -mt-2 text-[14px] text-muted">
        {fmtDate(meetup.event_date)} · {start}
      </p>
      <div className="mt-auto flex items-center justify-between gap-3 pt-1">
        <span className="seat-status num" data-full={open === 0}>
          {open === 0 ? 'Full' : `${open} ${open === 1 ? 'spot' : 'spots'} open`}
        </span>
        <span className="card-action">{open === 0 ? 'View details' : 'Request a seat'}</span>
      </div>
    </Link>
  );
}
