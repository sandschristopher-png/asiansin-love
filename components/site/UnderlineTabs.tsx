'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { useSlidingBar } from '@/components/site/useSlidingBar';

export type UnderlineTab = { key: string; label: string; href?: string };

/**
 * One row of plain text tabs with the hero's sliding 2px mint underline. Link tabs (href) navigate and mark the current
 * one with aria-current; button tabs call onSelect. 44px tap targets; scrolls sideways on narrow screens, never wraps.
 */
export function UnderlineTabs({
  items,
  active,
  onSelect,
  ariaLabel,
  className = '',
}: {
  items: readonly UnderlineTab[];
  active: string;
  onSelect?: (key: string) => void;
  ariaLabel: string;
  className?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const barStyle = useSlidingBar(listRef, active);
  const asTabs = !items.some((t) => t.href);
  return (
    <div
      ref={listRef}
      role={asTabs ? 'tablist' : undefined}
      aria-label={ariaLabel}
      className={`relative flex w-fit max-w-full gap-3.5 overflow-x-auto [scrollbar-width:none] sm:gap-6 ${className}`}
    >
      {items.map((t) => {
        const on = t.key === active;
        const cls = 'ul-tab inline-flex min-h-[44px] flex-none items-center whitespace-nowrap rounded-[6px] text-[13px] font-semibold sm:text-[14px]';
        const label = <span data-tab-label>{t.label}</span>;
        return t.href ? (
          <Link key={t.key} href={t.href} scroll={false} data-tab={t.key} data-active={on} aria-current={on ? 'page' : undefined} className={cls}>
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
