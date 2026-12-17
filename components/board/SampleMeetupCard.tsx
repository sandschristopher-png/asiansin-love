import Image from 'next/image';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { slotTimes } from '@/lib/board/format';
import { label } from '@/lib/markets';

/**
 * Landing-page sample table with Camille's matcha and park photos. Camille is the editorial host, never a member, so this
 * card is marked as a sample, is not a link to a real table, carries no Met IRL count and is always captioned with the
 * "editorial host, not a member" line. The real board cards (TableCard) never show her.
 */
export function SampleMeetupCard() {
  return (
    <figure className="space-y-3" aria-labelledby="sample-meetup-title">
      <div className="card overflow-hidden">
        <div className="grid grid-cols-2 gap-px bg-hairline">
          <div className="relative aspect-square bg-accent-tint">
            <Image
              src="/images/camille/sample-matcha.webp"
              alt="Camille, our editorial host, with an iced matcha at a cafe terrace"
              fill
              sizes="(min-width: 768px) 180px, 50vw"
              className="object-cover"
            />
          </div>
          <div className="relative aspect-square bg-accent-tint">
            <Image
              src="/images/camille/sample-park.webp"
              alt="Camille sitting on the grass in a city park with a yoga mat"
              fill
              sizes="(min-width: 768px) 180px, 50vw"
              className="object-cover"
            />
          </div>
        </div>

        <div className="space-y-3.5 p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="tag tag-accent">{label.chip('activities_walks')}</span>
            <span className="tag">Sample table</span>
          </div>
          <h3 id="sample-meetup-title" className="text-[17px] font-semibold leading-snug text-ink">
            Iced matcha, then a slow walk in the park
          </h3>
          <p className="flex items-start gap-1.5 text-sm text-ink-soft">
            <MapPin aria-hidden className="mt-0.5 h-4 w-4 flex-none text-accent" />
            <span>
              <span className="font-medium text-ink">Ayala Triangle Gardens</span>
              <span className="text-muted"> | Makati</span>
            </span>
          </p>
          <p className="text-sm text-ink-soft">
            Written by <span className="font-semibold text-ink">Camille</span>, our editor
          </p>
        </div>

        <div className="perforation" aria-hidden />
        <dl className="grid grid-cols-[1.2fr_1.3fr_0.8fr] gap-2 px-5 py-3.5">
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Date</dt>
            <dd className="mono text-[13px] font-semibold text-ink">Saturday</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">{label.slot('afternoon')}</dt>
            <dd className="mono text-[13px] font-semibold text-ink">{slotTimes('afternoon')}</dd>
          </div>
          <div className="text-right">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Code</dt>
            <dd className="mono text-[13px] font-semibold text-accent-strong">SAMPLE</dd>
          </div>
        </dl>
        <div className="flex items-center justify-between gap-3 border-t border-hairline bg-mist px-5 py-3">
          <span className="mono text-[13px] font-semibold text-muted">Sample only</span>
          <span className="text-xs font-semibold text-accent-strong">{label.group('small_3_4')}</span>
        </div>
      </div>

      <figcaption className="text-sm leading-relaxed text-ink-soft">
        <span className="font-semibold text-ink">Camille is our editorial host, not a member.</span> This sample shows how a
        table reads on the board: one public spot, a time window and a small group. She writes the city guides and keeps the
        boards tidy.{' '}
        <Link href="/tables" className="link">
          See this week&apos;s real tables
        </Link>
      </figcaption>
    </figure>
  );
}
