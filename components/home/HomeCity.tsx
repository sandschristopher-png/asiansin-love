'use client';

import Link from 'next/link';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { UnderlineTabs } from '@/components/site/UnderlineTabs';
import { DEFAULT_HERO_CITY, HERO_CITIES, type HeroCityKey } from '@/lib/cityHero';

const Ctx = createContext<{ city: HeroCityKey; setCity: (c: HeroCityKey) => void }>({ city: DEFAULT_HERO_CITY, setCity: () => {} });

/** The homepage's one active city, shared by the hero switcher and the board, so tapping a city updates both. */
export function HomeCityProvider({ children }: { children: ReactNode }) {
  const [city, setCity] = useState<HeroCityKey>(DEFAULT_HERO_CITY);
  return <Ctx.Provider value={{ city, setCity }}>{children}</Ctx.Provider>;
}

export const useHomeCity = () => useContext(Ctx);

/**
 * The homepage board: header strip (title and the one Post button), the city tabs attached to the board top, then the
 * active city's cards. Every city's panel is server-rendered and mounted, so switching is instant.
 */
export function HomeCityBoard({ panels }: { panels: Record<HeroCityKey, ReactNode> }) {
  const { city, setCity } = useHomeCity();
  const label = HERO_CITIES.find((c) => c.key === city)?.label ?? 'Manila';
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink md:text-[26px]" aria-live="polite">
          Open meetups in {label}
        </h2>
        <Link href="/meetups/new" className="btn-primary">+ Post a meetup</Link>
      </div>
      <UnderlineTabs
        className="mt-5"
        ariaLabel="Board city"
        items={HERO_CITIES.map((c) => ({ key: c.key, label: c.label }))}
        active={city}
        onSelect={(k) => setCity(k as HeroCityKey)}
      />
      {HERO_CITIES.map((c) => (
        <div key={c.key} role="tabpanel" hidden={c.key !== city} className="pt-6">
          {panels[c.key]}
        </div>
      ))}
      <div className="mt-6">
        <Link href={`/cities/${city}`} className="link inline-flex min-h-[44px] items-center text-sm font-semibold">All meetups in {label} this week</Link>
      </div>
    </div>
  );
}
