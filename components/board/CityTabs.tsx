'use client';

import { useT } from '@/lib/i18n/siteClient';
import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import { MARKETS, type CitySlug } from '@/lib/markets';

/** City pills on /members. All four fit on one line from 360px; on anything narrower the row scrolls to the open city. */
export function CityTabs({ active }: { active: CitySlug }) {
  const row = useRef<HTMLElement>(null);
  const t = useT();
  // Lights up on tap instead of waiting for the server.
  const [tapped, setTapped] = useState<CitySlug | null>(null);
  const shown = tapped ?? active;
  useLayoutEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>('[data-active="true"]');
    if (!el || !on || el.scrollWidth <= el.clientWidth) return;
    el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: 'instant' });
  }, [active]);
  return (
    <nav ref={row} aria-label={t('City')} className="relative mt-5 flex gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] sm:gap-2">
      {MARKETS.map((m) => (
        <Link key={m.slug} href={`/members/${m.slug}`} className="chip min-h-[40px] flex-none px-[7px] sm:px-3" onNavigate={() => setTapped(m.slug)} data-active={m.slug === shown} aria-current={m.slug === shown ? 'page' : undefined}>
          {t(m.slug === 'manila' ? 'Manila' : m.name)}
        </Link>
      ))}
    </nav>
  );
}
