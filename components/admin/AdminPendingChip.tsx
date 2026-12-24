'use client';

import { useEffect, useState } from 'react';

/**
 * Count chip shared by the avatar (unread notifications) and the Admin Console rows (pending
 * queues): solid slate, squared 6px, no shadow, no ring. Renders nothing at zero.
 */
export function CountChip({ count, className = '', label }: { count: number; className?: string; label?: string }) {
  if (!count || count <= 0) return null;
  return (
    <span
      aria-label={label ?? `${count} pending`}
      className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-[6px] bg-accent text-white text-[10px] font-semibold leading-none ${className}`}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

/**
 * Pending verifications + photo approvals + open reports (GET /api/admin/pending-count).
 * Only fetched when `enabled` (the caller already knows the member is staff); 0 otherwise.
 */
export function useAdminPendingCount(enabled: boolean, refreshKey?: unknown): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clears the count when the viewer is not staff
      setCount(0);
      return;
    }
    let cancelled = false;
    fetch('/api/admin/pending-count', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { total: 0 }))
      .then((j) => !cancelled && setCount(Number(j.total) || 0))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [enabled, refreshKey]);
  return count;
}
