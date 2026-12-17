import Link from 'next/link';
import { MapPin } from 'lucide-react';
import type { BoardTable } from '@/lib/board/types';
import { isToday } from '@/lib/board/expiry';
import { fmtDate, seatsLine, seatsOpen, slotTimes } from '@/lib/board/format';
import { cityName, label } from '@/lib/markets';

/**
 * A Hangout card styled as a flat boarding pass: white body (title, public venue, district, intent, host first name and
 * Met IRL), a perforation, a monospace strip (date, time, code) and a #F7F7F7 stub with the seats line.
 */
export function TableCard({ table, now, showCity = false }: { table: BoardTable; now: Date; showCity?: boolean }) {
  const today = isToday(table, table.city, now);
  const open = seatsOpen(table);
  return (
    <article className="card card-lift flex h-full flex-col overflow-hidden">
      <Link href={`/tables/${table.id}`} className="flex flex-1 flex-col focus-visible:outline-none focus-visible:[box-shadow:var(--glow-focus)]">
        <div className="flex-1 space-y-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="tag tag-accent">{label.chip(table.intent_tag)}</span>
            <span className="flex items-center gap-2">
              {today && (
                <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <span className="live-dot" aria-hidden />
                  Today
                </span>
              )}
              {showCity && <span className="text-xs text-muted">{cityName(table.city)}</span>}
            </span>
          </div>
          <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug text-ink">{table.title}</h3>
          <p className="flex items-start gap-1.5 text-sm text-ink-soft">
            <MapPin aria-hidden className="mt-0.5 h-4 w-4 flex-none text-accent" />
            <span>
              <span className="font-medium text-ink">{table.spot_name}</span>
              <span className="text-muted"> | {table.district}</span>
            </span>
          </p>
          <p className="flex items-center justify-between gap-2 text-sm text-ink-soft">
            <span>
              Hosted by <span className="font-semibold text-ink">{table.host_first_name}</span>
            </span>
            <span className="mono flex items-center gap-1.5 text-xs text-ink">
              <span className="live-dot" aria-hidden />
              Met IRL: {table.host_met_irl}
            </span>
          </p>
        </div>

        <div className="perforation" aria-hidden />
        <dl className="grid grid-cols-[1.2fr_1.3fr_0.8fr] gap-2 px-4 py-3">
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Date</dt>
            <dd className="mono text-[13px] font-semibold text-ink">{fmtDate(table.event_date)}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">{label.slot(table.time_slot)}</dt>
            <dd className="mono text-[13px] font-semibold text-ink">{slotTimes(table.time_slot)}</dd>
          </div>
          <div className="text-right">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Code</dt>
            <dd className="mono text-[13px] font-semibold text-accent-strong">{table.code}</dd>
          </div>
        </dl>
        <div className="flex items-center justify-between border-t border-hairline bg-mist px-4 py-2.5">
          <span className={`mono text-[13px] font-semibold ${open === 0 ? 'text-muted' : 'text-ink'}`}>{seatsLine(table)}</span>
          <span className="text-xs font-semibold text-accent-strong">{label.group(table.group_size)}</span>
        </div>
      </Link>
    </article>
  );
}
