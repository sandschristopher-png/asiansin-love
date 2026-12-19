'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, m } from 'framer-motion';
import { Search } from 'lucide-react';
import { EASE } from '@/components/motion/MotionProvider';
import { MARKETS } from '@/lib/markets';

interface Item {
  label: string;
  sub: string;
  href: string;
  keywords: string;
}

const CITY_ITEMS: Item[] = MARKETS.map((m) => ({
  label: m.name,
  sub: `${m.hubs.join(', ')} · ${m.country}`,
  href: `/cities/${m.slug}`,
  keywords: [m.name, m.slug, m.country, ...m.districts, ...m.hubs].join(' ').toLowerCase(),
}));

/**
 * City search. The three launch cities are built in; Enter opens the top result. A borderless tinted rounded-full bar
 * (hover deepens the tint, focus-within adds a soft pine ring), 36px (h-9) tall to sit on the Join button's midline.
 */
export function SearchBox({
  id,
  placeholder = 'Search a city',
  size = 'md',
  autoFocus = false,
  onNavigate,
}: {
  id?: string;
  placeholder?: string;
  size?: 'md' | 'lg';
  autoFocus?: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const prefetched = useRef(false);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return CITY_ITEMS;
    return CITY_ITEMS.filter((i) => i.keywords.includes(needle));
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const go = (item: Item | undefined) => {
    if (!item) return;
    setOpen(false);
    setQ('');
    onNavigate?.();
    router.push(item.href);
  };

  const h = size === 'lg' ? 'h-12' : 'h-9';
  const textSize = size === 'lg' ? 'text-base' : 'text-[16px] sm:text-[14px]';

  return (
    <div ref={box} className="relative w-full">
      <div
        className={`flex w-full items-center gap-2 rounded-full border-0 bg-[#0D1B1E]/[0.045] px-3.5 transition-[background-color,box-shadow] duration-200 hover:bg-[#0D1B1E]/[0.07] focus-within:ring-2 focus-within:ring-[#355E54]/40 ${h}`}
      >
        <Search aria-hidden className="h-4 w-4 shrink-0 text-accent" />
        <input
          id={id}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="Search a city"
          autoFocus={autoFocus}
          className={`h-full w-full min-w-0 bg-transparent text-ink placeholder:text-[#5F6B6D] focus:outline-none focus-visible:outline-none ${textSize}`}
          placeholder={placeholder}
          value={q}
          onFocus={() => {
            setOpen(true);
            if (!prefetched.current) {
              prefetched.current = true;
              CITY_ITEMS.forEach((item) => router.prefetch(item.href));
            }
          }}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === 'Enter') {
              e.preventDefault();
              go(results[active]);
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
        />
      </div>
      <AnimatePresence>
        {open && results.length > 0 && (
          <m.ul
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: -4, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: 0.18, ease: EASE }}
            className="card absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-80 overflow-auto p-1"
          >
            {results.map((r, i) => (
              <li key={r.href} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(r)}
                  className={`flex w-full items-center gap-3 rounded-[6px] px-3 py-2 text-left transition-colors duration-150 ${i === active ? 'bg-accent-tint' : 'hover:bg-[#0D1B1E]/[0.03]'}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{r.label}</span>
                    <span className="block truncate text-xs text-muted">{r.sub}</span>
                  </span>
                </button>
              </li>
            ))}
          </m.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
