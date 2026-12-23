'use client';

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

/** Width of the bar element before scaling; the bar is sized with scaleX so it only ever animates transform. */
const BAR_BASE = 100;

/**
 * The shared 1px mint-slate underline under the active tab (home city tabs, board filters). Measures the active label
 * inside the list and returns the bar's style: translateX + scaleX on a short decelerating ease, no overshoot. The first
 * placement snaps. Re-measures on resize and once web fonts load.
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
    transition: animate ? 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
  };
  return style;
}
