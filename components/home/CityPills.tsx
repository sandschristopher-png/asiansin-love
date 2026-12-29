'use client';

import { useT } from '@/lib/i18n/siteClient';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { m } from 'framer-motion';
import { useHomeCity } from '@/components/home/HomeCity';
import { TAB_ROW_EDGE, centerTab } from '@/components/site/useSlidingBar';
import { EASE } from '@/components/motion/MotionProvider';
import { HERO_CITIES, type HeroCityKey } from '@/lib/cityHero';

/**
 * The homepage's one city control, above the board: bare text tabs (no rule under the row) with a 2px accent underline under the
 * active city, which slides between tabs as one shared layout element (transform only, the editorial curve). No pill
 * track, box or fill. Selecting a city drives the board heading and listings below (HomeCity context). Real tabs: arrow
 * keys, Home and End; 48px targets.
 */
export function CityPills() {
  const { city, setCity } = useHomeCity();
  const t = useT();
  const listRef = useRef<HTMLDivElement>(null);

  // `t` changes with the language, and so do the widths.
  useEffect(() => {
    centerTab(listRef.current, listRef.current?.querySelector<HTMLElement>(`[data-tab="${city}"]`), true);
  }, [city, t]);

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
    <div ref={listRef} role="tablist" aria-label={t('Choose your city')} className={`relative flex w-fit max-w-full gap-4 overflow-x-auto [scrollbar-width:none] sm:gap-8 ${TAB_ROW_EDGE}`}>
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
            className="ul-tab relative inline-flex min-h-[48px] flex-none items-center whitespace-nowrap rounded-[8px] text-[14px] font-semibold sm:text-[16px]"
          >
            <span data-tab-label>{t(c.label)}</span>
            {on && (
              <m.span
                aria-hidden
                layoutId="home-city-underline"
                transition={{ duration: 0.24, ease: EASE }}
                className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
