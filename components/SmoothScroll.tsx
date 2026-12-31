'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const CORE_ROUTES = ['/', '/meetups', '/cities', '/cities/manila', '/cities/cebu-city', '/cities/phnom-penh', '/cities/bangkok', '/cities/chiang-mai', '/safety'] as const;

function canScrollAncestor(start: EventTarget | null, deltaY: number): boolean {
  let el = start instanceof Element ? start : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const oy = style.overflowY;
    if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && el.scrollHeight > el.clientHeight + 1) {
      if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      if (deltaY < 0 && el.scrollTop > 0) return true;
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Cross-platform smooth scrolling:
 * - PC: frame-rate-independent smooth glide for discrete desktop mouse wheels (leaves precision trackpads 1:1).
 * - iOS & Android: preserves native 60/120Hz compositor touch momentum while smoothing in-page #hash anchor jumps.
 * - Respects prefers-reduced-motion: reduce.
 */
export function SmoothScroll() {
  const router = useRouter();

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    let cancelled = false;
    const warm = () => {
      if (cancelled) return;
      CORE_ROUTES.forEach((route, idx) => {
        window.setTimeout(() => {
          if (!cancelled) router.prefetch(route);
        }, idx * 90);
      });
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(warm, { timeout: 1800 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }
    const timer = setTimeout(warm, 900);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [router]);

  useEffect(() => {
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia('(pointer: fine)');

    let rafId: number | null = null;
    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let lastTime = 0;

    const stopWheelGlide = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      document.documentElement.style.scrollBehavior = '';
      currentY = window.scrollY;
      targetY = currentY;
    };

    const step = (now: number) => {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;

      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.5) {
        window.scrollTo(0, targetY);
        stopWheelGlide();
        return;
      }

      // Frame-rate-independent exponential smoothing (~16% per 60Hz frame).
      const alpha = 1 - Math.pow(0.00025, dt);
      currentY += diff * alpha;
      window.scrollTo(0, currentY);
      rafId = requestAnimationFrame(step);
    };

    const onWheel = (event: WheelEvent) => {
      if (reducedQuery.matches || !finePointerQuery.matches) return;
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.deltaX !== 0) return;

      // Convert line/page wheel modes to pixels; skip small continuous trackpad streams so native inertia stays 1:1.
      const deltaPx =
        event.deltaMode === 1
          ? event.deltaY * 40
          : event.deltaMode === 2
            ? event.deltaY * window.innerHeight * 0.85
            : event.deltaY;

      const isDiscreteMouseWheel = event.deltaMode !== 0 || Math.abs(deltaPx) >= 50;
      if (!isDiscreteMouseWheel) return;
      if (canScrollAncestor(event.target, deltaPx)) return;

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxScroll <= 0) return;

      if (rafId === null) {
        currentY = window.scrollY;
        targetY = currentY;
      }

      const nextTarget = Math.min(maxScroll, Math.max(0, targetY + deltaPx));
      if (nextTarget === targetY && (targetY === 0 || targetY === maxScroll)) return;

      event.preventDefault();
      targetY = nextTarget;

      if (rafId === null) {
        document.documentElement.style.scrollBehavior = 'auto';
        lastTime = 0;
        rafId = requestAnimationFrame(step);
      }
    };

    // Guarantee smooth in-page #hash scrolling on iOS Safari, Android Chrome/WebView, and desktop browsers.
    const onClick = (event: MouseEvent) => {
      if (reducedQuery.matches || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const el = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(el instanceof HTMLAnchorElement)) return;
      const rawHref = el.getAttribute('href');
      if (!rawHref || rawHref === '#' || !rawHref.includes('#')) return;

      let url: URL;
      try {
        url = new URL(el.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.hash) return;

      const id = decodeURIComponent(url.hash.slice(1));
      const dest = document.getElementById(id);
      if (!dest) return;

      event.preventDefault();
      stopWheelGlide();
      dest.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.location.hash !== url.hash) {
        history.pushState(null, '', url.hash);
      }
    };

    const onInterrupt = () => {
      if (rafId !== null) stopWheelGlide();
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('click', onClick);
    window.addEventListener('touchstart', onInterrupt, { passive: true });
    window.addEventListener('keydown', onInterrupt, { passive: true });
    window.addEventListener('mousedown', onInterrupt, { passive: true });

    return () => {
      stopWheelGlide();
      window.removeEventListener('wheel', onWheel);
      document.removeEventListener('click', onClick);
      window.removeEventListener('touchstart', onInterrupt);
      window.removeEventListener('keydown', onInterrupt);
      window.removeEventListener('mousedown', onInterrupt);
    };
  }, []);

  return null;
}
