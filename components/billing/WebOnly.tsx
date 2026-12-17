'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { inNativeShellRuntime } from '@/lib/billing/nativeShell';
import { isNativeApp } from '@/lib/nativeApp';

const noop = () => () => {};
const inApp = () => inNativeShellRuntime() || isNativeApp();

/**
 * Renders billing UI (Stripe checkout, portal links) only once the browser confirms this is NOT the Android app shell.
 * The server render and any app build, including ones without the UA tag, get `fallback` instead.
 */
export function WebOnly({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const native = useSyncExternalStore(noop, inApp, () => true);
  return <>{native ? fallback : children}</>;
}

/** Hook form for components that branch on it. Server snapshot: treated as the app (billing hidden). */
export function useInNativeShell(): boolean {
  return useSyncExternalStore(noop, inApp, () => true);
}
