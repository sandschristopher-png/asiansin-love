'use client';

import { postJson } from '@/lib/client/api';
import { NATIVE_AUTH_NEXT_KEY, NATIVE_AUTH_REDIRECT } from '@/lib/nativeAuth';

/**
 * Starts Google or LINE sign-in in the Android app: the server builds the provider URL (and stores the PKCE verifier
 * cookie here in the WebView), and the system Custom Tab opens it. Resolves once the tab is open; the rest happens in
 * components/NativeAuthBridge.tsx when the app is opened by asia.meetin.app://auth/callback.
 */
export async function startNativeOAuth(provider: 'google' | 'line', returnTo: string | null): Promise<{ error: { message: string } | null }> {
  const r = await postJson<{ url: string }>('/api/auth/oauth', { provider, native: true });
  if (!r.ok) return { error: { message: r.error } };
  try {
    if (returnTo) localStorage.setItem(NATIVE_AUTH_NEXT_KEY, returnTo);
    else localStorage.removeItem(NATIVE_AUTH_NEXT_KEY);
  } catch {
    // storage unavailable: the member lands on the default page
  }
  try {
    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url: r.data.url });
    return { error: null };
  } catch (err) {
    return { error: { message: err instanceof Error ? err.message : 'The sign-in window could not open.' } };
  }
}
