'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { MARKETS } from '@/lib/markets';

interface Item {
  label: string;
  sub: string;
  href: string;
}

const CITY_ITEMS: Item[] = MARKETS.map((m) => ({ label: m.name, sub: `${m.country} | city board`, href: `/cities/${m.slug}` }));

/**
 * City search. The three launch cities are built in; Enter opens the top result. A borderless tinted 8px bar (hover
 * deepens the tint, focus adds a soft pine ring), 44px tall to sit on the Join button's midline.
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

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return CITY_ITEMS;
    return CITY_ITEMS.filter((i) => i.label.toLowerCase().includes(needle) || i.sub.toLowerCase().includes(needle));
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

  const h = size === 'lg' ? 'h-12 text-base' : 'h-11 text-sm';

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
        aria-label="Search a city"
        autoFocus={autoFocus}
        className={`field ${h} pl-9`}
        placeholder={placeholder}
        value={q}
        onFocus={() => setOpen(true)}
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
