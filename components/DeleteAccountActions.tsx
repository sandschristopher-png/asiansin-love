'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';

/**
 * The delete flow on /delete-account. Signed out: sign in first and come back. Signed in: type DELETE and confirm; the
 * server cancels an active Local Pass, deletes the account and signs out. Works in a browser and in the Android app.
 */
export function DeleteAccountActions() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setSignedIn(Boolean(data.user))).catch(() => setSignedIn(false));
  }, []);

  if (signedIn === null) return null;
  if (!signedIn) {
    return (
      <Link href="/join?returnTo=%2Fdelete-account%23in-app" className="btn-primary mt-1 !text-[#0D1B1E] !no-underline">
        Sign in to delete my account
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
    <div className="surface mt-2 space-y-3 p-4">
      <label className="block">
        <span className="label">Type DELETE to confirm</span>
        <input className="field num" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
      </label>
      <button type="button" className="btn-primary !text-[#0D1B1E] !no-underline" disabled={busy || word.trim() !== 'DELETE'} onClick={remove}>
        {busy ? 'Deleting' : 'Delete my account'}
      </button>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}

export default DeleteAccountActions;
