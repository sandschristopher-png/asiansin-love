'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useHomeCity } from '@/components/home/HomeCity';
import { HERO_CITIES, SPRING_EASE, SPRING_MS, type HeroCityKey } from '@/lib/cityHero';

/**
 * The one city selector, directly under the hero: three soft pills in a rounded track. A mint highlight slides to the
 * active city on a gentle spring. Selecting a city drives the board heading and listings below (HomeCity context).
 * Real tabs: arrow keys, Home and End; 48px targets.
 */
export function CityPills() {
  const { city, setCity } = useHomeCity();
  const trackRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; w: number } | null>(null);
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      const el = trackRef.current?.querySelector<HTMLElement>(`[data-city="${city}"]`);
      if (el) setPos({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [city]);

  useLayoutEffect(() => {
    if (!pos || animate) return;
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(id);
  }, [pos, animate]);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = HERO_CITIES.findIndex((c) => c.key === city);
    const n = HERO_CITIES.length;
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    setCity(HERO_CITIES[to].key);
    trackRef.current?.querySelector<HTMLElement>(`[data-city="${HERO_CITIES[to].key}"]`)?.focus();
  };

  const highlight: CSSProperties = {
    opacity: pos ? 1 : 0,
    width: pos?.w ?? 0,
    transform: `translateX(${pos?.x ?? 0}px)`,
    transition: animate ? `transform ${SPRING_MS}ms ${SPRING_EASE}, width ${SPRING_MS}ms ${SPRING_EASE}` : 'none',
  };

  return (
    <div ref={trackRef} role="tablist" aria-label="Choose your city" className="city-pills relative inline-flex max-w-full items-center rounded-full bg-white p-1.5">
      <span aria-hidden className="city-pill-highlight absolute bottom-1.5 left-0 top-1.5 rounded-full" style={highlight} />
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
            data-city={c.key}
            data-active={on}
            onClick={() => setCity(c.key as HeroCityKey)}
            onKeyDown={onKeyDown}
            className="city-pill relative z-[1] inline-flex min-h-[48px] items-center whitespace-nowrap rounded-full px-5 text-[15px] font-semibold sm:px-7 sm:text-[16px]"
          >
            {c.label}
          </button>
        );
      })}
    </div>
  );
}
