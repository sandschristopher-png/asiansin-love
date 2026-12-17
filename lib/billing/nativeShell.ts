/**
 * Runtime detection of the Capacitor Android shell in the browser, for hiding Stripe checkout and billing links inside
 * the app (Google Play policy). Defense in depth next to the server's user-agent check (isNativeShellUserAgent), because
 * Play Store builds released before the "MeetInAsiaApp" UA tag do not send it. Any one signal is enough:
 *
 *   1. window.Capacitor.isNativePlatform() is true (the bridge the shell injects into the remote page)
 *   2. window.Capacitor.getPlatform() is 'android' or 'ios'
 *   3. window.androidBridge exists (Capacitor's Android JavaScript interface, present in every shell version)
 *   4. the user agent carries the app tag or the Android WebView marker "; wv)"
 *
 * Pure and window-free so it can be unit tested (scripts/test-billing.mjs). Never throws.
 */
import { isNativeShellUserAgent } from '@/lib/billing/entitlements';

export interface ShellWindowLike {
  Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } | null;
  androidBridge?: unknown;
  navigator?: { userAgent?: string } | null;
}

export function detectNativeShell(w: ShellWindowLike | null | undefined): boolean {
  if (!w) return false;
  try {
    const cap = w.Capacitor;
    if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform() === true) return true;
    if (cap && typeof cap.getPlatform === 'function') {
      const platform = cap.getPlatform();
      if (platform === 'android' || platform === 'ios') return true;
    }
  } catch {
    // A half-initialised bridge still means we are inside the app.
    return true;
  }
  if (w.androidBridge != null) return true;
  return isNativeShellUserAgent(w.navigator?.userAgent);
}

/** Browser-side check. On the server (no window) it answers true, so checkout never renders until the browser confirms. */
export function inNativeShellRuntime(): boolean {
  if (typeof window === 'undefined') return true;
  return detectNativeShell(window as unknown as ShellWindowLike);
}
