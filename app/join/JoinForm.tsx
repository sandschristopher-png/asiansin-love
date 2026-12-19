'use client';

import { useState } from 'react';
import { Turnstile, ensureBotToken } from '@/components/forms/Turnstile';
import { postJson } from '@/lib/client/api';
import { supabase } from '@/lib/supabase/client';
import { isNativeApp } from '@/lib/nativeApp';
import { startNativeOAuth } from '@/lib/nativeOAuth';

const GoogleIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
  </svg>
);

/** Google OAuth or a 6-digit email code. Both create the account on first use; there is no password. */
export function JoinForm({ returnTo, initialError }: { returnTo: string | null; initialError: string | null }) {
  const [adult, setAdult] = useState(false);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [busy, setBusy] = useState<null | 'google' | 'email'>(null);
  const [error, setError] = useState<string | null>(initialError);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');

  const callback = () => `${window.location.origin}/auth/callback${returnTo ? `?next=${encodeURIComponent(returnTo)}` : ''}`;

  const google = async () => {
    if (!adult) return setError('Confirm you are 18 or older first.');
    setBusy('google');
    setError(null);
    const { error: err } = isNativeApp()
      ? await startNativeOAuth('google', returnTo)
      : await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callback() } });
    if (err) {
      setError(/provider is not enabled/i.test(err.message) ? 'Google sign-in is not available right now. Use email instead.' : 'Could not start Google sign-in.');
      setBusy(null);
    }
  };

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adult) return setError('Confirm you are 18 or older first.');
    setBusy('email');
    setError(null);
    const activeToken = await ensureBotToken(token);
    if (!activeToken) {
      setBusy(null);
      return setError('Please complete the bot check.');
    }
    const r = await postJson('/api/auth/magic-link', { email, returnTo, turnstile: activeToken, adult });
    setBusy(null);
    setToken(null);
    setTsKey((k) => k + 1);
    if (!r.ok) return setError(r.error);
    setCode('');
    setSent(true);
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('email');
    setError(null);
    const r = await postJson<{ next: string }>('/api/auth/verify-code', { email, code, returnTo });
    if (!r.ok) {
      setBusy(null);
      return setError(r.error);
    }
    // A full load so the header and every server component read the new session cookie.
    window.location.assign(r.data.next);
  };

  if (sent) {
    const digits = code.replace(/[\s-]/g, '');
    return (
      <div className="motion-rise space-y-4">
        <div className="space-y-2" role="status">
          <p className="num text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-strong">Code sent</p>
          <h2 className="text-lg font-semibold">Check your email</h2>
          <p className="text-sm leading-relaxed text-ink-soft">
            We sent a 6-digit code to <span className="font-semibold text-ink">{email.trim()}</span>. It expires in one hour.
          </p>
        </div>
        <form onSubmit={verifyCode} className="space-y-3" noValidate>
          <label className="block">
            <span className="label">Verification code</span>
            <input
              className="field num text-[18px] tracking-[0.3em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^\d\s-]/g, ''))}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={12}
              placeholder="123456"
              autoFocus
            />
          </label>
          <button type="submit" className="btn-primary w-full justify-center" disabled={busy !== null || digits.length < 6}>
            {busy === 'email' ? 'Checking' : 'Verify and continue'}
          </button>
        </form>
        {error && <p className="motion-fade text-sm text-danger" role="alert">{error}</p>}
        <button
          type="button"
          className="btn-quiet"
          onClick={() => {
            setSent(false);
            setError(null);
          }}
        >
          Use a different email or send a new code
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <label className="flex items-start gap-2 text-sm text-ink">
        <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-0.5 accent-[#355E54]" />
        <span>
          I am 18 or older and agree to the <a href="/terms" className="link">Terms</a> and <a href="/privacy" className="link">Privacy Policy</a>.
        </span>
      </label>
      <button type="button" className="btn-tint w-full justify-center" disabled={busy !== null} onClick={google}>
        <GoogleIcon />
        {busy === 'google' ? 'Opening Google' : 'Continue with Google'}
      </button>
      <div className="flex items-center gap-3 text-xs text-muted" aria-hidden>
        <span className="h-px flex-1 bg-[#0D1B1E]/10" /> or <span className="h-px flex-1 bg-[#0D1B1E]/10" />
      </div>
      <form onSubmit={sendCode} className="space-y-3" noValidate>
        <label className="block">
          <span className="label">Email</span>
          <input type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" required />
        </label>
        <Turnstile key={tsKey} onToken={setToken} />
        <button type="submit" className="btn-primary w-full justify-center" disabled={busy !== null || !email.trim()}>
          {busy === 'email' ? 'Sending' : 'Send verification code'}
        </button>
      </form>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}
