import Link from 'next/link';
import type { BoardTable } from '@/lib/board/types';
import { fmtDate, seatsOpen, slotTimes } from '@/lib/board/format';
import { cityName, label } from '@/lib/markets';

/**
 * A meetup card: four slots, nothing else.
 *   1. Category (plain muted text, with the city on all-city boards) and the seat status.
 *   2. The plan, up to two lines.
 *   3. One meta line: day · start time · public place.
 *   4. The host (a squared initial tile and first name) and "View details".
 * No icons, no tags, no counters, no codes: the full details live on the meetup page.
 */
export function MeetupCard({ meetup, showCity = false }: { meetup: BoardTable; now?: Date; showCity?: boolean }) {
  const open = seatsOpen(meetup);
  const start = slotTimes(meetup.time_slot).split(' ')[0];
  const category = showCity ? `${cityName(meetup.city)} · ${label.chip(meetup.intent_tag)}` : label.chip(meetup.intent_tag);
  return (
    <Link
      href={`/meetups/${meetup.id}`}
      className="card card-lift flex h-full flex-col gap-3 p-4 md:p-5 focus-visible:outline-offset-2"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-[13px] font-medium text-muted">{category}</span>
        <span className="seat-status num" data-full={open === 0}>
          {open === 0 ? 'Full' : `${open} ${open === 1 ? 'seat' : 'seats'} open`}
        </span>
      </div>
      <h3 className="line-clamp-2 text-[16px] font-semibold leading-snug text-ink">{meetup.title}</h3>
      <p className="num text-[13px] font-medium text-muted">
        {fmtDate(meetup.event_date)} · {start} · {meetup.place}
      </p>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-hairline pt-3">
        <span className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden className="flex h-7 w-7 flex-none items-center justify-center rounded-[6px] bg-[#E6F7F1] text-[13px] font-semibold text-[#064E3B]">
            {meetup.host_first_name.slice(0, 1).toUpperCase()}
          </span>
          <span className="truncate text-[13px] font-medium text-ink">{meetup.host_first_name}</span>
        </span>
        <span className="flex-none text-[13px] font-semibold text-[#047857]">View details</span>
      </div>
    </Link>
  );
}
