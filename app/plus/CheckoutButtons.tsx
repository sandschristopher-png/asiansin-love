'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import { useState } from 'react';
import { postJson } from '@/lib/client/api';
import { useInNativeShell } from '@/components/billing/WebOnly';

/**
 * Stripe Checkout buttons. Rendered only when the server allowed checkout (Stripe on, no app user agent), and then only
 * after the browser's runtime check (window.Capacitor, androidBridge, UA) confirms this is not the Android app.
 */
export function CheckoutButtons({ signedIn }: { signedIn: boolean }) {
  const native = useInNativeShell();
  const t = useT();
  const [busy, setBusy] = useState<null | 'monthly' | 'annual'>(null);
  const [error, setError] = useState<string | null>(null);
  if (native) return null;

  if (!signedIn) {
    return (
      <a href="/join?returnTo=%2Fplus" className="btn-primary">
        <T>Join to get Local Pass</T>
      </a>
    );
  }
  const go = async (plan: 'monthly' | 'annual') => {
    setBusy(plan);
    setError(null);
    const r = await postJson<{ url: string }>('/api/stripe/checkout', { plan });
    if (!r.ok) {
      setBusy(null);
      return setError(r.code === 'ALREADY_ACTIVE' ? t('You already have Local Pass. Manage it from My board.') : r.error);
    }
    window.location.assign(r.data.url);
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" disabled={busy !== null} onClick={() => go('monthly')}>
          <T>{busy === 'monthly' ? 'Opening checkout' : 'Monthly, $4'}</T>
        </button>
        <button type="button" className="btn-secondary" disabled={busy !== null} onClick={() => go('annual')}>
          <T>{busy === 'annual' ? 'Opening checkout' : 'Annual, $36'}</T>
        </button>
      </div>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}
