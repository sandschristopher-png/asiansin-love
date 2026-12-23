'use client';

import { useId, useState, type ReactNode } from 'react';

/**
 * One quiet row that opens in place: the label on the left, the site's thin chevron on the right (the same mark as the
 * selects). The panel is always in the HTML, eases open on the editorial curve, and is inert while closed.
 */
export function Disclosure({ label, children }: { label: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="group flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-4 rounded-[8px] text-left text-[14px] font-medium text-ink transition-colors duration-150 hover:text-accent-strong"
      >
        <span className="min-w-0">{label}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          className={`h-4 w-4 flex-none text-muted transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? 'rotate-180' : ''}`}
        >
          <path d="M4 6.25L8 10.25L12 6.25" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div
        id={id}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}
