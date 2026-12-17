'use client';

import { usePathname } from 'next/navigation';

/**
 * Wraps the page area in the root layout and re-mounts it whenever the pathname changes, so every route or view change
 * fades and rises in (220ms, see .route-enter). Search-param changes (filter chips) keep the same key and animate
 * through their own grids instead. The header and footer sit outside, so they never move.
 */
export function RouteEnter({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  return (
    <div key={pathname} className="route-enter">
      {children}
    </div>
  );
}
