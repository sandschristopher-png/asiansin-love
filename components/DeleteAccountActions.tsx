'use client';

import { useSite } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import { useState } from 'react';
import Link from 'next/link';
import { useSignedIn } from '@/lib/client/useSignedIn';

/**
 * The delete flow on /delete-account. Signed out: sign in first and come back. Signed in: type DELETE and confirm; the
 * server cancels an active Local Pass, deletes the account and signs out. Works in a browser and in the Android app.
 */
export function DeleteAccountActions() {
  const signedIn = useSignedIn();
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The page around this is in English, so the translated controls say which language they are in.
  const lang = useSite().locale;
  if (signedIn === null) return null;
  if (!signedIn) {
    return (
      <Link href="/join?returnTo=%2Fdelete-account%23in-app" className="btn-primary mt-1 !text-ink !no-underline" lang={lang}>
        <T>Sign in to delete my account</T>
      </Link>
    );
  }

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/account/delete', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not delete the account.');
      window.location.assign('/?deleted=1');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete the account.');
      setBusy(false);
    }
  };

  return (
    <div className="surface mt-2 space-y-3 p-4" lang={lang}>
      <label className="block">
        <span className="label"><T>Type DELETE to confirm</T></span>
        <input className="field num" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
      </label>
      <button type="button" className="btn-primary !text-ink !no-underline" disabled={busy || word.trim() !== 'DELETE'} onClick={remove}>
        <T>{busy ? 'Deleting' : 'Delete my account'}</T>
      </button>
      {error && <p className="text-sm text-danger" role="alert"><T>{error}</T></p>}
    </div>
  );
}

export default DeleteAccountActions;
