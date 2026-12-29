'use client';

import { useSitePath } from '@/lib/i18n/siteClient';

/**
 * Wraps the page area in the root layout and re-mounts it whenever the pathname changes, so every route or view change
 * fades and rises in (220ms, see .route-enter). Search-param changes (filter chips) keep the same key and animate
 * through their own grids instead. The header and footer sit outside, so they never move.
 */
export function RouteEnter({ children }: { children: React.ReactNode }) {
  const pathname = useSitePath();
  return (
    <div key={pathname} className="route-enter">
      {children}
    </div>
  );
}
