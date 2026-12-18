'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

type Variant = 'up' | 'left' | 'right' | 'mask';

/**
 * Reveals its children once when they scroll into view (IntersectionObserver, threshold 0.15, then disconnects).
 * The motion itself lives in globals.css ([data-reveal]): 700 ms, cubic-bezier(0.22, 1, 0.36, 1), transform and
 * opacity only. `up` glides 24px, `left` / `right` slide 28px in from that side, `mask` lifts each `.reveal-line` out of
 * its clipped line box. Under prefers-reduced-motion everything is shown at once, and a <noscript> rule in the layout
 * keeps content visible without JavaScript.
 */
export function ScrollReveal({
  children,
  variant = 'up',
  delay = 0,
  className = '',
  as: Tag = 'div',
}: {
  children: ReactNode;
  variant?: Variant;
  delay?: number;
  className?: string;
  as?: 'div' | 'li' | 'figure' | 'h1';
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      el.dataset.revealed = 'true';
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.revealed = 'true';
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as any}
      data-reveal={variant}
      className={className}
      style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
