'use client';

import { useEffect, useRef, useState } from 'react';

/** Realistic public meetup examples for the homepage preview. Illustrative only, not live board data. */
export const PLAN_EXAMPLES = [
  { city: 'Cebu City', plan: 'Evening walk around IT Park' },
  { city: 'Manila', plan: 'Coffee in Ayala Triangle' },
  { city: 'Phnom Penh', plan: 'Sunset walk in BKK1' },
  { city: 'Cebu City', plan: 'Catching a Friday movie' },
] as const;

export const PLAN_TICK_MS = 2800;

/**
 * Calm inline preview that slides vertically through example meetups every 2.8 s. Flat: white panel, 1px hairline,
 * 8px corners, the green live dot, no shadow. Hover or keyboard focus pauses it; prefers-reduced-motion keeps it on the
 * first example with no movement. Screen readers get the whole list once instead of a line that changes under them.
 */
export function PlanTicker() {
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const rowRef = useRef<HTMLLIElement>(null);
  const [rowH, setRowH] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const measure = () => setRowH(el.getBoundingClientRect().height);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (paused || reduced) return;
    const t = window.setInterval(() => {
      setAnimate(true);
      setIndex((i) => i + 1);
    }, PLAN_TICK_MS);
    return () => window.clearInterval(t);
  }, [paused, reduced]);

  // The list ends with a copy of the first example, so the last slide moves forward into it and then snaps back to the
  // real first row with the transition switched off: the loop never visibly rewinds.
  const onEnd = () => {
    if (index >= PLAN_EXAMPLES.length) {
      setAnimate(false);
      setIndex(0);
    }
  };
  const shown = reduced ? 0 : index;
  const rows = [...PLAN_EXAMPLES, PLAN_EXAMPLES[0]];

  return (
    <div
      className="inline-flex min-w-0 max-w-full items-center gap-3 rounded-[8px] border border-hairline bg-white py-2.5 pl-3.5 pr-4 text-left"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="live-dot flex-none" aria-hidden />
      <span className="hidden flex-none text-[13px] font-medium text-muted sm:inline">This week</span>
      <span className="hidden h-4 w-px flex-none bg-hairline sm:block" aria-hidden />
      <div className="relative min-w-0 flex-1 overflow-hidden" style={{ height: rowH || undefined }} aria-hidden>
        <ul
          className="plan-ticker-track"
          data-animate={animate && !reduced ? 'true' : 'false'}
          style={{ transform: `translateY(${-shown * rowH}px)` }}
          onTransitionEnd={onEnd}
        >
          {rows.map((r, i) => (
            <li key={i} ref={i === 0 ? rowRef : undefined} className="truncate whitespace-nowrap text-[15px] leading-6">
              <span className="font-semibold text-accent-strong">{r.city}</span>
              <span className="text-muted"> · </span>
              <span className="font-medium text-ink">{r.plan}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="sr-only">
        {PLAN_EXAMPLES.map((r) => (
          <li key={`${r.city}-${r.plan}`}>
            {r.city}: {r.plan}
          </li>
        ))}
      </ul>
    </div>
  );
}
