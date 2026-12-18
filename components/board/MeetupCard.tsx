import Link from 'next/link';
import type { BoardTable } from '@/lib/board/types';
import { isToday } from '@/lib/board/expiry';
import { fmtDate, seatsLine, seatsOpen, slotTimes } from '@/lib/board/format';
import { cityName, label } from '@/lib/markets';

/**
 * A meetup card on the board, styled as a flat boarding pass: white body (title, public place, intent, host first name and
 * Met IRL), a perforation, a metadata strip (date, time, code) and a #F7F8F7 stub with the seats line. Purely
 * typographic: no icons. With `showCity` the city gets a squared tag in its muted accent (Cebu terracotta, Manila sage,
 * Phnom Penh amber).
 */
const CITY_TAG: Record<string, string> = {
  'cebu-city': 'border-terracotta/30 bg-terracotta/10 text-terracotta',
  manila: 'border-sage/30 bg-sage/10 text-sage',
  'phnom-penh': 'border-amber/35 bg-amber/10 text-[#8A5A1C]',
};

export function MeetupCard({ meetup, now, showCity = false }: { meetup: BoardTable; now: Date; showCity?: boolean }) {
  const today = isToday(meetup, meetup.city, now);
  const open = seatsOpen(meetup);
  return (
    <article className="card card-lift flex h-full flex-col overflow-hidden">
      <Link href={`/meetups/${meetup.id}`} className="flex flex-1 flex-col rounded-[8px] focus-visible:outline-offset-[-2px]">
        <div className="flex-1 space-y-3.5 p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="tag tag-accent">{label.chip(meetup.intent_tag)}</span>
            <span className="flex items-center gap-2">
              {today && (
                <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <span className="live-dot" aria-hidden />
                  Today
                </span>
              )}
              {showCity && (
                <span className={`rounded-[6px] border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] ${CITY_TAG[meetup.city] ?? 'border-hairline text-muted'}`}>
                  {cityName(meetup.city)}
                </span>
              )}
            </span>
          </div>
          <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug text-ink">{meetup.title}</h3>
          <p className="text-sm text-ink-soft">
            <span className="text-muted">At </span>
            <span className="font-medium text-ink">{meetup.place}</span>
          </p>
          <p className="flex items-center justify-between gap-2 text-sm text-ink-soft">
            <span>
              Hosted by <span className="font-semibold text-ink">{meetup.host_first_name}</span>
            </span>
            <span className="num flex items-center gap-1.5 text-xs text-ink">
              <span className="live-dot" aria-hidden />
              Met IRL: {meetup.host_met_irl}
            </span>
          </p>
        </div>

        <div className="perforation" aria-hidden />
        <dl className="grid grid-cols-[1.2fr_1.3fr_0.8fr] gap-2 px-5 py-3.5">
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Date</dt>
            <dd className="num text-[13px] font-semibold text-ink">{fmtDate(meetup.event_date)}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">{label.slot(meetup.time_slot)}</dt>
            <dd className="num text-[13px] font-semibold text-ink">{slotTimes(meetup.time_slot)}</dd>
          </div>
          <div className="text-right">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Code</dt>
            <dd className="code text-[13px] font-semibold text-accent-strong">{meetup.code}</dd>
          </div>
        </dl>
        <div className="flex items-center justify-between border-t border-hairline bg-mist px-5 py-3">
          <span className={`num text-[13px] font-semibold ${open === 0 ? 'text-muted' : 'text-ink'}`}>{seatsLine(meetup)}</span>
          <span className="text-xs font-semibold text-accent-strong">{label.group(meetup.group_size)}</span>
        </div>
      </Link>
    </article>
  );
}
