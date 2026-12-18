'use client';

import { useRef, type KeyboardEvent } from 'react';
import { useHomeCity } from '@/components/home/HomeCity';
import { useSlidingBar } from '@/components/site/useSlidingBar';
import { HERO_CITIES, type HeroCityKey } from '@/lib/cityHero';

/**
 * The homepage's one city control, above the board: bare text tabs on a hairline with a 1px mint-slate underline under
 * the active city. No pill track or fill. Selecting a city drives the board heading and listings below (HomeCity
 * context). Real tabs: arrow keys, Home and End; 48px targets.
 */
export function CityPills() {
  const { city, setCity } = useHomeCity();
  const listRef = useRef<HTMLDivElement>(null);
  const barStyle = useSlidingBar(listRef, city);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = HERO_CITIES.findIndex((c) => c.key === city);
    const n = HERO_CITIES.length;
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    setCity(HERO_CITIES[to].key);
    listRef.current?.querySelector<HTMLElement>(`[data-tab="${HERO_CITIES[to].key}"]`)?.focus();
  };

  return (
    <div ref={listRef} role="tablist" aria-label="Choose your city" className="relative flex gap-8 overflow-x-auto border-b border-hairline [scrollbar-width:none]">
      {HERO_CITIES.map((c) => {
        const on = c.key === city;
        return (
          <button
            key={c.key}
            id={`city-tab-${c.key}`}
            aria-controls={`city-panel-${c.key}`}
            type="button"
            role="tab"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            data-tab={c.key}
            data-active={on}
            onClick={() => setCity(c.key as HeroCityKey)}
            onKeyDown={onKeyDown}
            className="ul-tab inline-flex min-h-[48px] flex-none items-center whitespace-nowrap rounded-[6px] text-[16px] font-semibold"
          >
            <span data-tab-label>{c.label}</span>
          </button>
        );
      })}
      <span aria-hidden className="city-bar" style={barStyle} />
    </div>
  );
}
