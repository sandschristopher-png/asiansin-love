'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Custom styled filter select at the end of /meetups ("Time: Any time / Morning / Afternoon / Evening").
 * Replaces native OS <select> chrome so the 8px trigger and 8px menu flow together in the Meet in Asia mint palette.
 */
export function PlanSelect({
  options,
  value,
  label = 'Plan',
}: {
  options: { value: string; label: string; href: string }[];
  value: string;
  label?: string;
}) {
  const router = useRouter();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const selectedIdx = Math.max(0, options.findIndex((o) => o.value === value));
  const [focusIdx, setFocusIdx] = useState(selectedIdx);
  const wrapRef = useRef<HTMLDivElement>(null);

  const current = options[selectedIdx] ?? options[0];
  const filtered = value !== 'any' && value !== '';

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = (opt: { value: string; label: string; href: string } | undefined) => {
    if (!opt) return;
    setOpen(false);
    if (opt.value !== value) {
      router.push(opt.href, { scroll: false });
    }
  };

  return (
    <div ref={wrapRef} className="relative flex min-h-[44px] flex-none items-center gap-2 text-[13px] font-medium text-muted">
      <span className="sr-only sm:not-sr-only">{label}:</span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          if (!open && wrapRef.current && typeof window !== 'undefined') {
            const rect = wrapRef.current.getBoundingClientRect();
            setAlignRight(rect.left + 180 > window.innerWidth && rect.right >= 176);
          }
          setFocusIdx(selectedIdx);
          setOpen((v) => !v);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!open) {
              setFocusIdx(selectedIdx);
              setOpen(true);
            } else {
              setFocusIdx((i) => Math.min(options.length - 1, i + 1));
            }
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) {
              setFocusIdx(selectedIdx);
              setOpen(true);
            } else {
              setFocusIdx((i) => Math.max(0, i - 1));
            }
          } else if (e.key === 'Enter' && open) {
            e.preventDefault();
            choose(options[focusIdx]);
          }
        }}
        className={`inline-flex h-9 cursor-pointer items-center gap-2.5 rounded-[8px] px-3.5 text-[14px] font-semibold text-[#0D1B1E] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#355E54]/40 ${
          open || filtered
            ? 'bg-[#D5E8E0] ring-1 ring-inset ring-[#8EAF9D]/50 hover:bg-[#C1E3D8]'
            : 'bg-[#0D1B1E]/[0.045] hover:bg-[#0D1B1E]/[0.07]'
        }`}
      >
        <span>{current?.label}</span>
        <span
          aria-hidden="true"
          className={`inline-block h-[6px] w-[6px] border-b-[1.5px] border-r-[1.5px] border-[#355E54] transition-transform duration-150 ${
            open ? 'translate-y-[1px] -rotate-135' : '-translate-y-[1px] rotate-45'
          }`}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className={`motion-drop card absolute top-[calc(100%+4px)] z-40 min-w-[164px] p-1 ${
            alignRight ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((o, idx) => {
            const isSelected = o.value === value;
            const isFocused = idx === focusIdx;
            return (
              <li key={o.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onMouseEnter={() => setFocusIdx(idx)}
                  onClick={() => choose(o)}
                  className={`flex min-h-[36px] w-full items-center justify-between gap-3 rounded-[6px] px-3 py-1.5 text-left text-[14px] transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[#D5E8E0] font-semibold text-[#0D1B1E]'
                      : isFocused
                        ? 'bg-[#E8F1E9] font-medium text-[#0D1B1E]'
                        : 'font-medium text-[#374345] hover:bg-[#E8F1E9] hover:text-[#0D1B1E]'
                  }`}
                >
                  <span>{o.label}</span>
                  {isSelected && <span aria-hidden="true" className="live-dot" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
