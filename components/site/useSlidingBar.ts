'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';

/** Width of the bar element before scaling; the bar is sized with scaleX so it only ever animates transform. */
const BAR_BASE = 100;

/**
 * On phones a tab row runs to both screen edges, so a long one slides under the edge instead of being cut off inside the
 * page margin. The padding keeps the first tab in line with the page and leaves the same margin after the last one.
 */
export const TAB_ROW_EDGE = 'max-sm:-mx-5 max-sm:max-w-[calc(100%+40px)] max-sm:scroll-px-5 max-sm:px-5';

/** Slides a row that is too long for the screen until `tab` is in the middle. Rows that fit never move. */
export function centerTab(list: HTMLElement | null | undefined, tab: HTMLElement | null | undefined, smooth: boolean) {
  if (!list || !tab || list.scrollWidth <= list.clientWidth) return;
  const calm = !smooth || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior: calm ? 'instant' : 'smooth' });
}

/**
 * The shared 1px mint-slate underline under the active tab (home city tabs, board filters). Measures the active label
 * inside the list and returns the bar's style: translateX + scaleX on a short decelerating ease, no overshoot. The first
 * placement snaps. Re-measures on resize, when a label changes (another language) and once web fonts load, and keeps the
 * active tab in view.
 */
export function useSlidingBar(listRef: RefObject<HTMLElement | null>, activeKey: string, labelSelector = '[data-tab-label]') {
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null);
  const [animate, setAnimate] = useState(false);
  const centered = useRef<string | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const list = listRef.current;
      const label = list?.querySelector<HTMLElement>(`[data-tab="${CSS.escape(activeKey)}"] ${labelSelector}`);
      if (!list || !label) return;
      const l = list.getBoundingClientRect();
      const r = label.getBoundingClientRect();
      setBar({ x: r.left - l.left + list.scrollLeft, w: r.width });
      // A tapped tab glides to the middle; the first one, and a row that changed size, are simply there.
      centerTab(list, label.closest<HTMLElement>('[data-tab]'), centered.current !== null && centered.current !== activeKey);
      centered.current = activeKey;
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (listRef.current) {
      ro.observe(listRef.current);
      listRef.current.querySelectorAll('[data-tab]').forEach((tab) => ro.observe(tab));
    }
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
