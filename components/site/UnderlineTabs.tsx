'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { TAB_ROW_EDGE, useSlidingBar } from '@/components/site/useSlidingBar';

export type UnderlineTab = { key: string; label: string; href?: string };

/**
 * One row of plain text tabs with the hero's sliding 2px mint underline. Link tabs (href) navigate and mark the current
 * one with aria-current, and light up on tap instead of waiting for the server; button tabs call onSelect. 44px tap targets; on narrow screens the row scrolls
 * sideways to the screen edge, never wraps.
 */
export function UnderlineTabs({
  items,
  active,
  onSelect,
  ariaLabel,
  className = '',
  inPage = false,
}: {
  items: readonly UnderlineTab[];
  active: string;
  onSelect?: (key: string) => void;
  ariaLabel: string;
  className?: string;
  /** Link tabs that only filter what is already on the page: the address changes, nothing is fetched. */
  inPage?: boolean;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  // The tapped link tab, kept only until the page it was tapped on moves on.
  const [tapped, setTapped] = useState<{ from: string; key: string } | null>(null);
  const shown = tapped?.from === active ? tapped.key : active;
  const barStyle = useSlidingBar(listRef, shown);
  const asTabs = !items.some((t) => t.href);
  return (
    <div
      ref={listRef}
      role={asTabs ? 'tablist' : undefined}
      aria-label={ariaLabel}
      className={`relative flex w-fit max-w-full gap-2.5 overflow-x-auto [scrollbar-width:none] sm:gap-6 ${TAB_ROW_EDGE} ${className}`}
    >
      {items.map((t) => {
        const on = t.key === shown;
        const cls = 'ul-tab inline-flex min-h-[44px] flex-none items-center whitespace-nowrap rounded-[6px] text-[12.5px] font-semibold sm:text-[14px]';
        const label = <span data-tab-label>{t.label}</span>;
        return t.href ? (
          <Link key={t.key} href={t.href} scroll={false} onNavigate={(e) => {
            if (!inPage) return setTapped({ from: active, key: t.key });
            e.preventDefault();
            if (!on) window.history.pushState(null, '', t.href);
          }} data-tab={t.key} data-active={on} aria-current={on ? 'page' : undefined} className={cls}>
            {label}
          </Link>
        ) : (
          <button key={t.key} type="button" role="tab" aria-selected={on} data-tab={t.key} data-active={on} onClick={() => onSelect?.(t.key)} className={cls}>
            {label}
          </button>
        );
      })}
      <span aria-hidden className="city-bar" style={barStyle} />
    </div>
  );
}
