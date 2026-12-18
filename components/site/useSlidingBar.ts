'use client';

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';
import { SPRING_EASE, SPRING_MS } from '@/lib/cityHero';

/** Width of the bar element before scaling; the bar is sized with scaleX so it only ever animates transform. */
const BAR_BASE = 100;

/**
 * The shared 2px mint bar under the active tab (hero city switcher, board filters). Measures the active label inside
 * the list and returns the bar's style: translateX + scaleX on the stiffness 380 / damping 32 spring curve. The first
 * placement snaps; later moves spring. Re-measures on resize and once web fonts load.
 */
export function useSlidingBar(listRef: RefObject<HTMLElement | null>, activeKey: string, labelSelector = '[data-tab-label]') {
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null);
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      const list = listRef.current;
      const label = list?.querySelector<HTMLElement>(`[data-tab="${CSS.escape(activeKey)}"] ${labelSelector}`);
      if (!list || !label) return;
      const l = list.getBoundingClientRect();
      const r = label.getBoundingClientRect();
      setBar({ x: r.left - l.left + list.scrollLeft, w: r.width });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (listRef.current) ro.observe(listRef.current);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [listRef, activeKey, labelSelector]);

  useLayoutEffect(() => {
    if (!bar || animate) return;
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(id);
  }, [bar, animate]);

  const style: CSSProperties = {
    width: BAR_BASE,
    opacity: bar ? 1 : 0,
    transform: bar ? `translateX(${bar.x}px) scaleX(${bar.w / BAR_BASE})` : undefined,
    transition: animate ? `transform ${SPRING_MS}ms ${SPRING_EASE}` : 'none',
  };
  return style;
}
