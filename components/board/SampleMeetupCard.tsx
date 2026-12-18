import Link from 'next/link';
import type { CSSProperties } from 'react';
import { slotTimes } from '@/lib/board/format';
import { label } from '@/lib/markets';

/**
 * Sample meetup card written by Camille. It carries no photos (no dual-cropped faces), only squared 6px labels. Camille is the editorial host, never a member, so this
 * card is marked as a sample, is not a link to a real meetup, carries no Met IRL count and is always captioned with the
 * "editorial host, not a member" line. The real board cards (MeetupCard) never show her.
 */
export function SampleMeetupCard() {
  return (
    <figure className="card h-full overflow-hidden" aria-labelledby="sample-meetup-title">
      <div>
        <div className="space-y-3.5 p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="tag tag-accent">{label.chip('activities_walks')}</span>
            <span className="city-tag" style={{ '--city': '#3F6A58' } as CSSProperties}>Sample card</span>
          </div>
          <h3 id="sample-meetup-title" className="text-[17px] font-semibold leading-snug text-ink">
            Iced matcha, then a slow walk in the park
          </h3>
          <p className="text-sm text-ink-soft">
            <span className="text-muted">At </span>
            <span className="font-medium text-ink">Ayala Triangle Gardens</span>
            <span className="text-muted"> · Makati</span>
          </p>
          <p className="text-sm text-ink-soft">
            Written by <span className="font-semibold text-ink">Camille</span>, our editor
          </p>
        </div>

        <div className="perforation" aria-hidden />
        <dl className="grid grid-cols-[1.2fr_1.3fr_0.8fr] gap-2 px-5 py-3.5">
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Date</dt>
            <dd className="num text-[13px] font-semibold text-ink">Saturday</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">{label.slot('afternoon')}</dt>
            <dd className="num text-[13px] font-semibold text-ink">{slotTimes('afternoon')}</dd>
          </div>
          <div className="text-right">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Code</dt>
            <dd className="code text-[13px] font-semibold text-accent-strong">SAMPLE</dd>
          </div>
        </dl>
        <div className="flex items-center justify-between gap-3 border-t border-hairline bg-mist px-5 py-3">
          <span className="num text-[13px] font-semibold text-muted">Sample only</span>
          <span className="text-xs font-semibold text-accent-strong">{label.group('small_3_4')}</span>
        </div>
      </div>

      {/* Tucked into the card as its footer, so the disclaimer always travels with the sample and stays compact. */}
      <figcaption className="border-t border-hairline px-5 py-3.5 text-[13px] leading-relaxed text-ink-soft">
        <span className="font-semibold text-ink">Camille is our editorial host, not a member.</span> This sample shows how a
        meetup card reads: one public place, a time window and a small group.{' '}
        <Link href="/meetups" className="link">
          See this week&apos;s board
        </Link>
      </figcaption>
    </figure>
  );
}
