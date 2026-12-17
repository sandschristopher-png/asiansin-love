'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Very light scroll-linked parallax for the hero's edge photos. It writes one CSS variable (--hero-shift, in px) on its
 * own element while the hero is near the viewport; each photo turns that into a small `translate` by its own --depth.
 * One passive scroll listener and one requestAnimationFrame per frame, no animation library. Skipped entirely below lg
 * (the side photos are hidden there) and when prefers-reduced-motion is on.
 */
export function HeroParallax({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wide = window.matchMedia('(min-width: 1024px)');
    let frame = 0;

    const apply = () => {
      frame = 0;
      if (reduce.matches || !wide.matches) {
        el.style.removeProperty('--hero-shift');
        return;
      }
      // The hero is the first thing on the page: 0 at the top, growing with scroll, and capped once the hero has left
      // the screen so the photos never drift far.
      const shift = Math.min(el.offsetTop + el.offsetHeight, Math.max(0, window.scrollY));
      el.style.setProperty('--hero-shift', `${shift.toFixed(1)}px`);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    reduce.addEventListener('change', onScroll);
    wide.addEventListener('change', onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      reduce.removeEventListener('change', onScroll);
      wide.removeEventListener('change', onScroll);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
