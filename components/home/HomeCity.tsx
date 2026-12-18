'use client';

import Link from 'next/link';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { DEFAULT_HERO_CITY, HERO_CITIES, type HeroCityKey } from '@/lib/cityHero';

const Ctx = createContext<{ city: HeroCityKey; setCity: (c: HeroCityKey) => void }>({ city: DEFAULT_HERO_CITY, setCity: () => {} });

/** The homepage's one active city: the pills under the hero set it, the board heading and listings read it. */
export function HomeCityProvider({ children }: { children: ReactNode }) {
  const [city, setCity] = useState<HeroCityKey>(DEFAULT_HERO_CITY);
  return <Ctx.Provider value={{ city, setCity }}>{children}</Ctx.Provider>;
}

export const useHomeCity = () => useContext(Ctx);

/**
 * The homepage board for the active city: one heading, the one Post button, then that city's cards. There is no second
 * city row here: the pills above are the only city control. Every city's panel is server-rendered and mounted, so
 * switching is instant.
 */
export function HomeCityBoard({ panels }: { panels: Record<HeroCityKey, ReactNode> }) {
  const { city } = useHomeCity();
  const label = HERO_CITIES.find((c) => c.key === city)?.label ?? 'Manila';
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-[26px] font-semibold tracking-[-0.025em] text-ink md:text-[32px]" aria-live="polite">
          Open meetups in {label}
        </h2>
        <Link href="/meetups/new" className="btn-primary">+ Post a meetup</Link>
      </div>
      {HERO_CITIES.map((c) => (
        <div key={c.key} id={`city-panel-${c.key}`} role="tabpanel" aria-labelledby={`city-tab-${c.key}`} hidden={c.key !== city} className="pt-8">
          {panels[c.key]}
        </div>
      ))}
      <div className="mt-6">
        <Link href={`/cities/${city}`} className="link inline-flex min-h-[44px] items-center text-sm font-semibold">All meetups in {label} this week</Link>
      </div>
    </div>
  );
}
