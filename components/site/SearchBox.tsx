'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Search } from 'lucide-react';
import { MARKETS } from '@/lib/markets';

interface Item {
  label: string;
  sub: string;
  href: string;
}

const CITY_ITEMS: Item[] = MARKETS.map((m) => ({ label: m.name, sub: `${m.country} | city board`, href: `/cities/${m.slug}` }));

let spotCache: Item[] | null = null;

/**
 * City and spot search. Cities are built in; public spots load once from /api/spots on first focus. Enter opens the top
 * result. Squared field with the cyan focus ring.
 */
export function SearchBox({
  id,
  placeholder = 'Search a city or spot',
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
  const [spots, setSpots] = useState<Item[]>(spotCache ?? []);
  const box = useRef<HTMLDivElement>(null);

  const loadSpots = () => {
    if (spotCache) return;
    fetch('/api/spots')
      .then((r) => (r.ok ? r.json() : { spots: [] }))
      .then((j: { spots?: { slug: string; name: string; district: string; city: string }[] }) => {
        spotCache = (j.spots ?? []).map((s) => ({
          label: s.name,
          sub: `${s.district} | ${MARKETS.find((m) => m.slug === s.city)?.name ?? ''}`,
          href: `/map?spot=${encodeURIComponent(s.slug)}`,
        }));
        setSpots(spotCache);
      })
      .catch(() => {});
  };

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const all = [...CITY_ITEMS, ...spots];
    if (!needle) return CITY_ITEMS;
    return all.filter((i) => i.label.toLowerCase().includes(needle) || i.sub.toLowerCase().includes(needle)).slice(0, 8);
  }, [q, spots]);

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

  const h = size === 'lg' ? 'h-12 text-base' : 'h-10 text-sm';

  return (
    <div ref={box} className="relative w-full">
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent" />
      <input
        id={id}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-label="Search a city or spot"
        autoFocus={autoFocus}
        className={`field ${h} pl-9`}
        placeholder={placeholder}
        value={q}
        onFocus={() => {
          setOpen(true);
          loadSpots();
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
      {open && results.length > 0 && (
        <ul id={listId} role="listbox" className="card motion-drop absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-80 overflow-auto p-1">
          {results.map((r, i) => (
            <li key={r.href} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r)}
                className={`flex w-full items-center gap-3 rounded-[6px] px-3 py-2 text-left ${i === active ? 'bg-accent-tint' : ''}`}
              >
                <MapPin aria-hidden className="h-4 w-4 flex-none text-accent" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">{r.label}</span>
                  <span className="block truncate text-xs text-muted">{r.sub}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
