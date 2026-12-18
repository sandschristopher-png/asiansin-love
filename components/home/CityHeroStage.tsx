'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { CitySwitcher } from '@/components/home/CitySwitcher';
import { useHomeCity } from '@/components/home/HomeCity';
import { HERO_CITIES, HERO_EXIT_MS, type HeroCityKey } from '@/lib/cityHero';

const PANEL_ID = 'city-stage';

/**
 * The homepage hero: a wide photo stage that opens on Manila, with the city names as the control.
 *
 * All three photos are mounted from the first render (stacked layers, Manila with priority, the others eager), so a
 * tap never waits on the network or shows a blank frame. The incoming layer fades in from 1.07x to 1x over 550 ms
 * while the outgoing one fades out to 1.04x over 450 ms, both on the ease-out curve, overlapping. The active photo
 * drifts 1 to 1.025x over 12 s on an inner wrapper. Only opacity and transform animate. Under reduced motion it is an
 * instant crossfade with no scale and no drift (globals.css).
 *
 * The stage reads and sets the homepage's shared city (HomeCity.tsx), so the board below follows every tap.
 */
export function CityHeroStage() {
  const { city: active, setCity: setActive } = useHomeCity();
  const [leaving, setLeaving] = useState<HeroCityKey | null>(null);
  // Track the outgoing photo whenever the city changes, from the hero or from the board tabs (adjusted during render).
  const [shown, setShown] = useState(active);
  if (shown !== active) {
    setLeaving(shown);
    setShown(active);
  }
  // The outgoing layer returns to idle once its exit has finished.
  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => setLeaving(null), HERO_EXIT_MS + 50);
    return () => window.clearTimeout(id);
  }, [leaving, active]);

  const select = (key: HeroCityKey) => setActive(key);

  const city = HERO_CITIES.find((c) => c.key === active) ?? HERO_CITIES[0];

  return (
    <div className="min-w-0">
      <div
        id={PANEL_ID}
        className="city-stage relative w-full overflow-hidden rounded-[8px] border border-[#D7E0DD] bg-[#111817] min-h-[480px] sm:min-h-[540px] md:min-h-[600px]"
      >
        {HERO_CITIES.map((c, i) => (
          <div
            key={c.key}
            className="city-layer absolute inset-0"
            data-state={c.key === active ? 'active' : c.key === leaving ? 'leaving' : 'idle'}
            aria-hidden={c.key !== active}
          >
            <div className="city-drift absolute inset-0">
              <Image
                src={c.src}
                alt={c.key === active ? c.alt : ''}
                fill
                sizes="(min-width: 1200px) 1168px, 100vw"
                priority={i === 0}
                loading={i === 0 ? undefined : 'eager'}
                className="absolute inset-0 h-full w-full object-cover"
                style={{ objectPosition: c.focus }}
              />
            </div>
          </div>
        ))}

        {/* One directional scrim keeps the type crisp on the lower edge without darkening the face near the top. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[3] bg-gradient-to-t from-black/80 via-black/35 to-black/15" />

        <div className="relative z-[4] flex min-h-[inherit] flex-col justify-end gap-5 p-5 sm:p-8 md:gap-7 md:p-12">
          <div className="max-w-[640px] space-y-3">
            <h1 className="font-wordmark text-[32px] font-bold leading-[1.04] tracking-[-0.035em] text-white sm:text-[44px] md:text-[56px]">
              Make new friends over coffee.
            </h1>
            <p key={city.key} className="city-line text-[15px] leading-snug text-white/85 md:text-[17px]" aria-live="polite">
              {city.line}
            </p>
          </div>
          <CitySwitcher cities={HERO_CITIES} active={active} onChange={select} panelId={PANEL_ID} />
        </div>
      </div>

      <p className="mt-3 text-xs text-muted">
        Public places only, 18+. Photos: Camille, our editorial host, not a member.
      </p>
    </div>
  );
}
