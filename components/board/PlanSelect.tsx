'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

/**
 * The Time filter on /meetups ("Time: Any time / Morning / Afternoon / Evening"): a custom listbox, never a native <select>.
 * White paper, one ink hairline and 8px corners, the same sheet as the Share board menu. Opening moves focus into the list
 * (arrows, Home, End, Enter, Space, Escape); an outside click or focus moving elsewhere closes it, so it is never open
 * together with Share board. Choosing an option only changes the address; the page filters what it already has.
 * The header's language choice uses the same list: `trigger` replaces the button's look, and `onPick` the address change.
 */
export function PlanSelect({
  options,
  value,
  label = 'Time',
  trigger,
  onPick,
}: {
  options: { value: string; label: string; href?: string; lang?: string }[];
  value: string;
  label?: string;
  trigger?: { className: string; wrapClassName: string; caretClassName: string; content: ReactNode };
  onPick?: (value: string) => void;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const selectedIdx = Math.max(0, options.findIndex((o) => o.value === value));
  const [focusIdx, setFocusIdx] = useState(selectedIdx);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const current = options[selectedIdx] ?? options[0];
  const filtered = value !== 'any' && value !== '';
  const optionId = (i: number) => `${listId}-${i}`;

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus({ preventScroll: true });
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const show = () => {
    if (wrapRef.current) {
      const rect = wrapRef.current.getBoundingClientRect();
      setAlignRight(rect.left + 188 > window.innerWidth && rect.right >= 184);
    }
    setFocusIdx(selectedIdx);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    buttonRef.current?.focus({ preventScroll: true });
  };
  const choose = (i: number) => {
    const opt = options[i];
    close();
    if (!opt || opt.value === value) return;
    if (onPick) onPick(opt.value);
    else if (opt.href) window.history.pushState(null, '', opt.href);
  };

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1;
    const move: Record<string, number> = { ArrowDown: Math.min(last, focusIdx + 1), ArrowUp: Math.max(0, focusIdx - 1), Home: 0, End: last };
    if (e.key in move) {
      e.preventDefault();
      setFocusIdx(move[e.key]);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(focusIdx);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  return (
    <div
      ref={wrapRef}
      className={trigger ? `relative flex-none ${trigger.wrapClassName}` : 'relative flex min-h-[44px] flex-none items-center gap-2 text-[13px] font-medium text-muted'}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      {!trigger && <span className="sr-only sm:not-sr-only" aria-hidden="true">{label}:</span>}
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${current?.label ?? ''}`}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            show();
          }
        }}
        className={trigger ? trigger.className : `inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-[8px] border px-3.5 text-[14px] font-semibold text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          open || filtered ? 'border-accent bg-accent-tint' : 'border-control bg-white hover:border-accent'
        }`}
      >
        {trigger ? trigger.content : <span>{current?.label}</span>}
        <span
          aria-hidden="true"
          className={`${trigger ? trigger.caretClassName : 'inline-block'} h-[6px] w-[6px] border-b-[1.5px] border-r-[1.5px] border-accent transition-transform ${
            open ? 'translate-y-[1px] -rotate-135' : '-translate-y-[1px] rotate-45'
          }`}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={optionId(focusIdx)}
          onKeyDown={onListKey}
          className={`motion-scale origin-top absolute ${trigger ? 'top-[calc(100%+10px)]' : 'top-[calc(100%+4px)]'} z-30 min-w-[172px] rounded-[8px] border border-sage-line bg-white p-1 focus:outline-none focus-visible:outline-none ${
            alignRight || trigger ? 'right-0' : 'left-0 sm:left-auto sm:right-0'
          }`}
        >
          {options.map((o, i) => {
            const selected = o.value === value;
            return (
              <li
                key={o.value}
                id={optionId(i)}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setFocusIdx(i)}
                onClick={() => choose(i)}
                className={`flex min-h-[40px] cursor-pointer select-none items-center justify-between gap-3 rounded-[6px] px-3 text-[14px] text-ink transition-colors ${
                  selected ? 'bg-accent-tint font-semibold' : 'font-medium'
                } ${i === focusIdx ? (selected ? 'ring-1 ring-inset ring-sage-line' : 'bg-canvas') : ''}`}
              >
                <span lang={o.lang}>{o.label}</span>
                {selected && (
                  <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 flex-none text-accent" aria-hidden="true">
                    <path d="M4.5 10.5L8.2 14.2L15.5 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
