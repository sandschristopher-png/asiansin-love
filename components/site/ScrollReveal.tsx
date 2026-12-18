'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

type Variant = 'up' | 'left' | 'right' | 'lines';

/**
 * Reveals its children once when 15% of the box enters the viewport (IntersectionObserver, threshold 0.15, once).
 * The CSS lives in globals.css ([data-reveal]): 700 ms cubic-bezier(0.22, 1, 0.36, 1); `up` rises 24px, `left`/`right`
 * slide 28px, `lines` draws the hairlines of an .index-rows list in from the left. `delay` staggers siblings (70 ms per
 * meetup card). Without scripts or with prefers-reduced-motion the content is simply there.
 */
export function ScrollReveal({
  children,
  variant = 'up',
  delay = 0,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode;
  variant?: Variant;
  delay?: number;
  className?: string;
  as?: 'div' | 'figure' | 'li' | 'section';
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      el.setAttribute('data-shown', '');
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.setAttribute('data-shown', '');
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const style = delay ? ({ '--reveal-delay': `${delay}ms` } as CSSProperties) : undefined;
  return (
    <Tag ref={ref as never} data-reveal={variant} className={className} style={style}>
      {children}
    </Tag>
  );
}
