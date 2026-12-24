'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { EASE } from '@/components/motion/MotionProvider';

/** Four seconds, plus reading time for the longer server messages. */
const showFor = (text: string) => Math.min(8000, Math.max(4000, text.length * 75));

type Nudge<F extends string> = { field: F; text: string; seq: number };

/**
 * State for the bubbles of one form: at most one is open. `show` opens a bubble over a field, `clear` closes it (call it
 * from the field's onChange, so fixing the field dismisses it), and it closes on its own after a few seconds.
 */
export function useFieldBubble<F extends string>() {
  const [nudge, setNudge] = useState<Nudge<F> | null>(null);
  const seq = useRef(0);
  const show = useCallback((field: F, text: string) => setNudge({ field, text, seq: ++seq.current }), []);
  const clear = useCallback((field?: F) => setNudge((n) => (n && (!field || n.field === field) ? null : n)), []);

  useEffect(() => {
    if (!nudge) return;
    const id = window.setTimeout(() => setNudge((n) => (n === nudge ? null : n)), showFor(nudge.text));
    return () => window.clearTimeout(id);
  }, [nudge]);

  return { nudge, show, clear };
}

/**
 * Wraps a form field or checkbox and floats a small bubble right above it, with a pointer to the field. The bubble is out
 * of the flow, so nothing on the page moves. Opening it brings the field into view, focuses it and nudges it once.
 */
export function FieldBubble<F extends string>({
  field,
  nudge,
  pointer = 24,
  className = '',
  children,
}: {
  field: F;
  nudge: Nudge<F> | null;
  /** Where the pointer sits, in px from the field's left edge (7 lands on a bare checkbox). */
  pointer?: number;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const open = nudge?.field === field ? nudge : null;
  const seq = open?.seq;

  useEffect(() => {
    const el = ref.current;
    if (!seq || !el) return;
    const control = el.querySelector<HTMLElement>('input, select, textarea');
    control?.focus({ preventScroll: true });
    control?.setAttribute('aria-describedby', id);
    const box = el.getBoundingClientRect();
    // Room for the header and the bubble above, and for the field itself below.
    if (box.top < 140 || box.top + Math.min(box.height, 120) > window.innerHeight) el.scrollIntoView({ block: 'center' });
    // Restarting the class replays the nudge when the same button is pressed again.
    el.classList.remove('field-nudge');
    void el.offsetWidth;
    el.classList.add('field-nudge');
    return () => {
      el.classList.remove('field-nudge');
      control?.removeAttribute('aria-describedby');
    };
  }, [seq, id]);

  // The bubble's own corner is 8px, so its left edge sits a little before the pointer.
  const left = Math.min(0, pointer - 18);
  return (
    <div ref={ref} className={`relative ${className}`} data-nudged={open ? '' : undefined}>
      <AnimatePresence>
        {open && (
          <m.div
            key={open.seq}
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, transition: { duration: 0.16, ease: EASE } }}
            transition={{ duration: 0.22, ease: EASE }}
            className="field-bubble"
            style={{ left, transformOrigin: `${pointer - left}px 100%` }}
          >
            <span id={id} role="alert">{open.text}</span>
            <span aria-hidden="true" className="field-bubble-pointer" style={{ left: pointer - left - 5 }} />
          </m.div>
        )}
      </AnimatePresence>
      {children}
    </div>
  );
}
