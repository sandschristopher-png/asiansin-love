'use client';

import { useState, useSyncExternalStore } from 'react';
import { postJson } from '@/lib/client/api';
import { isNativeApp } from '@/lib/nativeApp';

const noop = () => () => {};

/** Stripe Checkout buttons. Rendered only when the server allowed checkout; hidden again if this turns out to be the app. */
export function CheckoutButtons({ signedIn }: { signedIn: boolean }) {
  const native = useSyncExternalStore(noop, isNativeApp, () => false);
  const [busy, setBusy] = useState<null | 'monthly' | 'annual'>(null);
  const [error, setError] = useState<string | null>(null);
  if (native) return null;

  if (!signedIn) {
    return (
      <a href="/join?returnTo=%2Fplus" className="btn-primary">
        Join to get Local Pass
      </a>
    );
  }
  const go = async (plan: 'monthly' | 'annual') => {
    setBusy(plan);
    setError(null);
    const r = await postJson<{ url: string }>('/api/stripe/checkout', { plan });
    if (!r.ok) {
      setBusy(null);
      return setError(r.code === 'ALREADY_ACTIVE' ? 'You already have Local Pass. Manage it from My board.' : r.error);
    }
    window.location.assign(r.data.url);
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" disabled={busy !== null} onClick={() => go('monthly')}>
          {busy === 'monthly' ? 'Opening checkout' : 'Monthly, $4'}
        </button>
        <button type="button" className="btn-secondary" disabled={busy !== null} onClick={() => go('annual')}>
          {busy === 'annual' ? 'Opening checkout' : 'Annual, $36'}
        </button>
      </div>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}
