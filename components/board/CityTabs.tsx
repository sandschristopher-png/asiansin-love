'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef } from 'react';
import { MARKETS, type CitySlug } from '@/lib/markets';

/** City pills on /members. All four fit on one line from 360px; on anything narrower the row scrolls to the open city. */
export function CityTabs({ active }: { active: CitySlug }) {
  const row = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>('[data-active="true"]');
    if (!el || !on || el.scrollWidth <= el.clientWidth) return;
    el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: 'instant' });
  }, [active]);
  return (
    <nav ref={row} aria-label="City" className="relative mt-5 flex gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] sm:gap-2">
      {MARKETS.map((m) => (
        <Link key={m.slug} href={`/members/${m.slug}`} className="chip min-h-[40px] flex-none px-[7px] sm:px-3" data-active={m.slug === active} aria-current={m.slug === active ? 'page' : undefined}>
          {m.slug === 'manila' ? 'Manila' : m.name}
        </Link>
      ))}
    </nav>
  );
}
