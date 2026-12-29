'use client';

import { useT } from '@/lib/i18n/siteClient';
import { useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { setMeetupQuery, useMeetupQuery } from '@/lib/client/meetupSearch';

/** The board on the page being viewed (the homepage, /meetups and each city page have one). */
export const BOARD_ID = 'open-meetups';

function showBoard() {
  const board = document.getElementById(BOARD_ID);
  if (!board) return;
  const { top } = board.getBoundingClientRect();
  if (top >= 0 && top < window.innerHeight * 0.6) return;
  board.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

/**
 * Meetup search. Typing filters the board on the page at once; on a page without a board, Enter opens /meetups with the
 * search applied. A white rounded-full bar with a control-green edge (focus-within adds an accent ring), 36px (h-9) tall
 * to sit on the Join button's midline.
 */
export function SearchBox({ inMenu = false, onSubmit }: { inMenu?: boolean; onSubmit?: () => void }) {
  const router = useRouter();
  const t = useT();
  const pathname = usePathname() || '/';
  const q = useMeetupQuery();
  const input = useRef<HTMLInputElement>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hasBoard = pathname === '/' || pathname === '/meetups' || pathname.startsWith('/cities/');

  return (
    <form
      role="search"
      className="flex h-9 w-full items-center gap-2 rounded-full border border-control bg-card pl-3.5 pr-1 transition-[border-color,box-shadow] duration-200 hover:border-accent focus-within:ring-2 focus-within:ring-accent"
      onSubmit={(e) => {
        e.preventDefault();
        input.current?.blur();
        onSubmit?.();
        if (!hasBoard) router.push('/meetups');
        // The phone menu pushes the page down, so wait for it to close.
        else setTimeout(showBoard, inMenu ? 280 : 0);
      }}
    >
      <Search aria-hidden className="h-4 w-4 shrink-0 text-accent" />
      <input
        ref={input}
        type="text"
        role="searchbox"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={60}
        aria-label={t('Search meetups')}
        className="h-full w-full min-w-0 text-ellipsis bg-transparent text-[16px] text-ink placeholder:text-muted focus:outline-none focus-visible:outline-none sm:text-[14px]"
        placeholder={t('Search meetups (coffee, movie, dinner, BGC...)')}
        value={q}
        onChange={(e) => {
          setMeetupQuery(e.target.value);
          // After a short pause: the browser stops a smooth scroll while someone is still typing in the box.
          clearTimeout(scrollTimer.current);
          if (e.target.value.trim() && !inMenu) scrollTimer.current = setTimeout(showBoard, 300);
        }}
      />
      {q && (
        <button
          type="button"
          aria-label={t('Clear search')}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
          onClick={() => {
            setMeetupQuery('');
            input.current?.focus();
          }}
        >
          <X aria-hidden className="h-4 w-4" />
        </button>
      )}
    </form>
  );
}
