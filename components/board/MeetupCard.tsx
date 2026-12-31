'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import Link from 'next/link';
import type { BoardTable } from '@/lib/board/types';
import { fmtDate, seatsLine, seatsOpen, slotTimes } from '@/lib/board/format';
import { cityName } from '@/lib/markets';

/**
 * One open ledger row on the board, directly on the section surface (render it inside a <ul>):
 *   1. Creator portrait in a circle (signed Intro Card photo or soft sage-mint monogram fallback).
 *   2. Plain metadata: city, day and 12-hour AM/PM window, separated by middle dots.
 *   3. The plan, then who hosts it and the public place.
 *   4. How many are going and one hairline button. The whole row is the link, so the button is a styled span.
 */
export function MeetupCard({ meetup, showCity = true }: { meetup: BoardTable; now?: Date; showCity?: boolean }) {
  const t = useT();
  const open = seatsOpen(meetup);
  const meta = [
    showCity ? cityName(meetup.city) : '',
    fmtDate(meetup.event_date),
    slotTimes(meetup.time_slot),
    meetup.ladies_only ? 'Ladies only' : '',
  ]
    .filter(Boolean)
    .map((x) => t(x));
  const initial = (meetup.host_first_name.trim().slice(0, 1) || 'M').toUpperCase();
  return (
    <li className="ledger-row">
      <Link
        href={`/meetups/${meetup.id}`}
        prefetch={true}
        className="press group grid gap-x-10 gap-y-3 rounded-[8px] py-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:py-7"
      >
        <span className="flex min-w-0 items-start gap-4">
          {meetup.host_photo ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={meetup.host_photo}
              alt=""
              className="host-avatar mt-0.5"
              loading="lazy"
              decoding="async"
              draggable={false}
              data-protect-photo
            />
          ) : (
            <span aria-hidden="true" className="host-avatar-fallback mt-0.5">
              {initial}
            </span>
          )}
          <span className="min-w-0 space-y-1.5">
            <span className="meta block text-ink-soft">{meta.join(' · ')}</span>
            <span className="block text-[19px] font-semibold leading-snug tracking-[-0.015em] text-ink md:text-[21px]">{meetup.title}</span>
            <span className="block text-[14px] text-muted">
              <T vars={{ name: meetup.host_first_name }} slots={{ b: { className: 'font-medium text-ink' } }}>{'Hosted by <b>{name}</b>'}</T> · {meetup.place}
            </span>
          </span>
        </span>
        <span className="flex items-center gap-6 pl-[60px] md:justify-end md:pl-0">
          <span className="meta num text-ink-soft">{t(seatsLine(meetup))}</span>
          <span className="btn-secondary group-hover:border-accent group-hover:bg-accent-tint">
            <T>{open === 0 ? 'View details' : 'Request a seat'}</T>
          </span>
        </span>
      </Link>
    </li>
  );
}
