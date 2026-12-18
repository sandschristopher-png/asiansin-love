'use client';

import { useRef, type KeyboardEvent } from 'react';
import type { HeroCity, HeroCityKey } from '@/lib/cityHero';
import { useSlidingBar } from '@/components/site/useSlidingBar';

/**
 * The oversized city names are the control: a tablist of large Space Grotesk words, one row at every width, with a
 * single 2px mint bar that glides (spring curve, transform only) from the previous city to the tapped one.
 * Arrow keys, Home and End move between cities; focus rings are mint.
 */
export function CitySwitcher({
  cities,
  active,
  onChange,
  panelId,
}: {
  cities: readonly HeroCity[];
  active: HeroCityKey;
  onChange: (key: HeroCityKey) => void;
  panelId: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const barStyle = useSlidingBar(listRef, active);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = cities.findIndex((c) => c.key === active);
    const to =
      e.key === 'ArrowRight' ? (i + 1) % cities.length
      : e.key === 'ArrowLeft' ? (i - 1 + cities.length) % cities.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? cities.length - 1
      : -1;
    if (to < 0) return;
    e.preventDefault();
    onChange(cities[to].key);
    tabRefs.current[cities[to].key]?.focus();
  };

  return (
    <div ref={listRef} role="tablist" aria-label="Choose a city" className="relative flex w-full items-center gap-x-[0.35em] whitespace-nowrap font-wordmark text-[clamp(1.375rem,6vw,4.5rem)] font-bold leading-none tracking-[-0.035em]">
      {cities.map((c, i) => {
        const on = c.key === active;
        return (
          <div key={c.key} className="flex items-center gap-x-[0.35em]">
            {i > 0 && <span aria-hidden className="text-white/25">/</span>}
            <button
              ref={(el) => { tabRefs.current[c.key] = el; }}
              type="button"
              role="tab"
              id={`city-tab-${c.key}`}
              aria-selected={on}
              aria-controls={panelId}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(c.key)}
              onKeyDown={onKeyDown}
              data-active={on}
              data-tab={c.key}
              className="city-tab inline-flex min-h-[44px] items-center rounded-[6px] text-white"
            >
              <span data-tab-label>{c.label}</span>
            </button>
          </div>
        );
      })}
      <span
        aria-hidden
        className="city-bar"
        style={barStyle}
      />
    </div>
  );
}
