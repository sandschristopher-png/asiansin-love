'use client';

import Link from 'next/link';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { DEFAULT_HERO_CITY, HERO_CITIES, type HeroCityKey } from '@/lib/cityHero';

const Ctx = createContext<{ city: HeroCityKey; setCity: (c: HeroCityKey) => void }>({ city: DEFAULT_HERO_CITY, setCity: () => {} });

/** The homepage's one active city: the city tabs set it, the board heading and listings read it. */
export function HomeCityProvider({ children }: { children: ReactNode }) {
  const [city, setCity] = useState<HeroCityKey>(DEFAULT_HERO_CITY);
  return <Ctx.Provider value={{ city, setCity }}>{children}</Ctx.Provider>;
}

export const useHomeCity = () => useContext(Ctx);

/**
 * The homepage board for the active city: one heading, the one Post button (hidden when the city is empty, where the
 * empty state carries its own), then that city's rows and a link to its full board. The city tabs above are the only
 * city control. Every city's panel is server-rendered and mounted, so switching is instant.
 */
export function HomeCityBoard({ panels, emptyCities = [] }: { panels: Record<HeroCityKey, ReactNode>; emptyCities?: readonly HeroCityKey[] }) {
  const { city } = useHomeCity();
  // An empty city shows its own "+ Post the first meetup" button, so the header button steps aside: one Post per view.
  const empty = emptyCities.includes(city);
  const label = HERO_CITIES.find((c) => c.key === city)?.label ?? 'Manila';
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="display text-[28px] font-bold text-ink md:text-[36px]" aria-live="polite">
          Open meetups in {label}
        </h2>
        {!empty && <Link href="/meetups/new" className="btn-primary">+ Post a meetup</Link>}
      </div>
      {HERO_CITIES.map((c) => (
        <div key={c.key} id={`city-panel-${c.key}`} role="tabpanel" aria-labelledby={`city-tab-${c.key}`} hidden={c.key !== city} className="pt-4">
          {panels[c.key]}
        </div>
      ))}
      <div className={empty ? 'mt-3' : 'mt-6'}>
        <Link href={`/cities/${city}`} className="link inline-flex min-h-[44px] items-center text-sm">All meetups in {label} this week</Link>
      </div>
    </div>
  );
}
