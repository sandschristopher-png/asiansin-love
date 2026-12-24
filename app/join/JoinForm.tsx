'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FieldBubble, useFieldBubble } from '@/components/feedback/FieldBubble';
import { Turnstile, ensureBotToken } from '@/components/forms/Turnstile';
import { postJson } from '@/lib/client/api';
import { supabase } from '@/lib/supabase/client';
import { isNativeApp } from '@/lib/nativeApp';
import { startNativeOAuth } from '@/lib/nativeOAuth';
import { BIRTH_YEAR_KEY, checkBirthYear } from '@/lib/birthYear';
import { joinHref, type JoinMode } from '@/lib/joinMode';

const GoogleIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
  </svg>
);

const LineIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="#06C755" aria-hidden="true">
    <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
  </svg>
);

type OAuthProvider = 'google' | 'line';
type JoinField = 'birth' | 'adult' | 'email';
const ADULT_FIRST = "Please confirm you're 18+ first";
const PROVIDER_NAME: Record<OAuthProvider, string> = { google: 'Google', line: 'LINE' };

/** Google or LINE sign-in, or a 6-digit email code. Each creates the account on first use; there is no password.
 * Sign in mode uses the same handlers without the 18+ box, and its email code only goes to an address that already has an account. */
export function JoinForm({ mode, returnTo, initialError }: { mode: JoinMode; returnTo: string | null; initialError: string | null }) {
  const signin = mode === 'signin';
  const [adult, setAdult] = useState(false);
  const [birthYear, setBirthYear] = useState('');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [busy, setBusy] = useState<null | OAuthProvider | 'email'>(null);
  const [error, setError] = useState<string | null>(initialError);
  const [sent, setSent] = useState(false);
  const { nudge, show, clear } = useFieldBubble<JoinField>();
  const [code, setCode] = useState('');

  const callback = () => {
    const url = new URL('/auth/callback', window.location.origin);
    if (returnTo) url.searchParams.set('next', returnTo);
    if (signin) url.searchParams.set('mode', mode);
    return url.toString();
  };

  // The two modes share one path, and following a link between them can keep the tab title of the one loaded first.
  useEffect(() => {
    document.title = `${signin ? 'Sign in' : 'Join'} | Meet in Asia`;
  }, [signin]);

  // Back from Google or LINE can restore this page from the browser's cache with the buttons still disabled: free them.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setBusy(null);
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  // In the Android app the provider opens in a Custom Tab. Closing it without finishing frees the buttons too.
  useEffect(() => {
    if (!isNativeApp()) return;
    let cancelled = false;
    let handle: { remove: () => Promise<void> } | null = null;
    import('@capacitor/browser')
      .then(({ Browser }) => Browser.addListener('browserFinished', () => setBusy((b) => (b === 'email' ? b : null))))
      .then((listener) => {
        if (cancelled) void listener.remove();
        else handle = listener;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      void handle?.remove().catch(() => {});
    };
  }, []);

  /** Joining needs an adult birth year and the 18+ box. The year waits in this browser for the intro card. */
  const adultReady = () => {
    if (signin) return true;
    const born = checkBirthYear(birthYear, new Date());
    if (!born.ok) {
      show('birth', born.error);
      return false;
    }
    if (!adult) {
      show('adult', ADULT_FIRST);
      return false;
    }
    try {
      localStorage.setItem(BIRTH_YEAR_KEY, String(born.year));
    } catch {
      // storage unavailable: the intro card asks again
    }
    return true;
  };

  const oauth = async (provider: OAuthProvider) => {
    if (!adultReady()) return;
    setBusy(provider);
    setError(null);
    const { error: err } = isNativeApp()
      ? await startNativeOAuth(provider, returnTo)
      : await supabase.auth.signInWithOAuth({
          // LINE is a custom OIDC provider in Supabase ("custom:line"), named the same way in lib/nativeOAuth.ts.
          provider: provider === 'line' ? 'custom:line' : 'google',
          options: { redirectTo: callback() },
        });
    if (err) {
      const name = PROVIDER_NAME[provider];
      setError(/provider is not enabled/i.test(err.message) ? `${name} sign-in is not available right now. Use email instead.` : `Could not start ${name} sign-in.`);
      setBusy(null);
    }
  };

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adultReady()) return;
    if (!email.trim()) return show('email', 'Enter your email first');
    setBusy('email');
    setError(null);
    const activeToken = await ensureBotToken(token);
    if (!activeToken) {
      setBusy(null);
      return setError('Please complete the bot check.');
    }
    const r = await postJson('/api/auth/magic-link', { email, returnTo, turnstile: activeToken, adult, birthYear, mode });
    setBusy(null);
    setToken(null);
    setTsKey((k) => k + 1);
    if (!r.ok) return r.field === 'birth' || r.field === 'adult' || r.field === 'email' ? show(r.field, r.error) : setError(r.error);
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
          <p className="text-[15px] font-semibold text-ink">Code sent</p>
          <h2 className="text-lg font-semibold">Check your email</h2>
          <p className="text-sm leading-relaxed text-ink-soft">
            {signin ? 'If this email has an account, we sent a 6-digit code to ' : 'We sent a 6-digit code to '}
            <span className="font-semibold text-ink">{email.trim()}</span>. It expires in one hour.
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
      {!signin && (
        <FieldBubble field="birth" nudge={nudge}>
          <label className="block">
            <span className="label">Birth year</span>
            <input
              className="field num"
              value={birthYear}
              onChange={(e) => {
                setBirthYear(e.target.value.replace(/\D/g, ''));
                clear('birth');
              }}
              inputMode="numeric"
              autoComplete="bday-year"
              maxLength={4}
              required
            />
            <span className="hint mt-1 block">Private. Other members never see it.</span>
          </label>
        </FieldBubble>
      )}
      {!signin && (
        <FieldBubble field="adult" nudge={nudge} pointer={9}>
          <label className="flex items-start gap-2.5 text-sm text-ink">
            <input
              type="checkbox"
              checked={adult}
              onChange={(e) => {
                setAdult(e.target.checked);
                clear('adult');
              }}
              className="check mt-px"
            />
            <span>
              I am 18 or older and agree to the <a href="/terms" className="link">Terms</a> and <a href="/privacy" className="link">Privacy Policy</a>.
            </span>
          </label>
        </FieldBubble>
      )}
      <div className="space-y-3">
        <button type="button" className="btn-tint w-full justify-center" disabled={busy !== null} onClick={() => oauth('google')}>
          <GoogleIcon />
          {busy === 'google' ? 'Opening Google' : 'Continue with Google'}
        </button>
        <button type="button" className="btn-tint w-full justify-center" disabled={busy !== null} onClick={() => oauth('line')}>
          <LineIcon />
          {busy === 'line' ? 'Opening LINE' : 'Continue with LINE'}
        </button>
      </div>
      <div className="flex items-center gap-3 text-xs text-muted" aria-hidden>
        <span className="h-px flex-1 bg-sage-line/60" /> or <span className="h-px flex-1 bg-sage-line/60" />
      </div>
      <form onSubmit={sendCode} className="space-y-3" noValidate>
        <FieldBubble field="email" nudge={nudge}>
          <label className="block">
            <span className="label">Email</span>
            <input
              type="email"
              className="field"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clear('email');
              }}
              autoComplete="email"
              inputMode="email"
              required
            />
          </label>
        </FieldBubble>
        <Turnstile key={tsKey} onToken={setToken} />
        <button type="submit" className="btn-primary w-full justify-center" disabled={busy !== null}>
          {busy === 'email' ? 'Sending' : 'Send verification code'}
        </button>
      </form>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <p className="text-sm text-ink-soft">
        {signin ? 'New here? ' : 'Already have an account? '}
        <Link href={joinHref(signin ? 'join' : 'signin', returnTo)} className="link">{signin ? 'Join the board' : 'Sign in'}</Link>
      </p>
    </div>
  );
}
