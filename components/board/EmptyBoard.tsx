import Link from 'next/link';
import { Accent } from '@/components/site/SectionHeading';

const STEPS = [
  { n: '01', title: 'Name a public place', body: 'A cafe, park, mall or restaurant anyone can walk into.' },
  { n: '02', title: 'Pick a day and a slot', body: 'Any day in the next two weeks: morning, afternoon or early evening.' },
  { n: '03', title: 'Keep it small', body: 'Two to six seats. Small boards fill fast once the first card is up.' },
] as const;

/**
 * A few meetup cards (or none) should read like an intimate club board, not an empty feed: the open seats on the board
 * are framed by a "your meetup here" slot that invites the first move.
 */
export function OpenSlotCard({ cityName, first }: { cityName: string; first: boolean }) {
  return (
    <div className="flex h-full min-h-[260px] flex-col justify-between rounded-[8px] border border-dashed border-hairline-strong bg-white/60 p-5">
      <div className="space-y-3">
        <p className="eyebrow">Open slot</p>
        <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-ink">{first ? `Be the first meetup in ${cityName} this week` : 'Room for one more meetup'}</h3>
        <p className="text-sm leading-relaxed text-ink-soft">
          Name a public cafe, park, mall or restaurant, pick a day in the next two weeks and a time slot. One good meetup card is
          how a city board starts.
        </p>
      </div>
      <Link href="/meetups/new" className="btn-secondary mt-5 self-start">
        + Post a meetup
      </Link>
    </div>
  );
}

/**
 * Empty state for a board with no meetup cards to show: an editorial panel on sand (eyebrow, accent heading and three
 * hairline-divided steps) instead of a stark centered icon. `clearHref` turns it into the "nothing matches" version.
 */
export function EmptyBoardPanel({ cityName, clearHref }: { cityName: string; clearHref?: string | null }) {
  const filtered = Boolean(clearHref);
  return (
    <div className="motion-rise grid gap-8 rounded-[8px] border border-hairline bg-[#F1ECE3] px-6 py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12 md:px-10 md:py-12">
      <div className="space-y-3">
        <p className="eyebrow">{filtered ? 'Nothing matches yet' : 'Open board'}</p>
        <h2 className="heading-editorial text-[26px] text-ink md:text-[30px]">
          {filtered ? (
            <>
              No meetups match this <Accent>filter</Accent> yet
            </>
          ) : (
            <>
              Be the <Accent>first</Accent> meetup in {cityName} this week
            </>
          )}
        </h2>
        <p className="max-w-[440px] text-[15px] leading-relaxed text-ink-soft">
          The board resets every week. Post a plan for coffee, a walk or a movie, and people nearby can grab a seat.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link href="/meetups/new" className="btn-secondary">
            + Post a meetup
          </Link>
          {filtered && clearHref && (
            <Link href={clearHref} className="btn-quiet">
              Show all meetups
            </Link>
          )}
        </div>
      </div>
      <ol className="index-rows self-center">
        {STEPS.map((s) => (
          <li key={s.n}>
            <span className="index-num">{s.n}</span>
            <div>
              <h3 className="text-[15px] font-semibold text-ink">{s.title}</h3>
              <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
