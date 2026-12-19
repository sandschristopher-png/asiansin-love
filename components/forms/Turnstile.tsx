'use client';

import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string; callback: (t: string) => void; 'expired-callback'?: () => void; theme?: string; size?: string }) => string;
      reset: (id?: string) => void;
      remove: (id: string) => void;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('turnstile'));
    document.head.appendChild(s);
  });
  return scriptPromise;
}

function hasZeroBits(bytes: Uint8Array, bits: number): boolean {
  let rem = bits;
  for (let i = 0; i < bytes.length && rem > 0; i++) {
    if (rem >= 8) {
      if (bytes[i] !== 0) return false;
      rem -= 8;
    } else {
      const mask = 0xff << (8 - rem);
      if ((bytes[i] & mask) !== 0) return false;
      rem = 0;
    }
  }
  return true;
}

type ChallengePayload =
  | { mode: 'builtin'; ts: number; nonce: string; ipHash: string; bits: number; sig: string }
  | { mode: 'dev-skip' | 'enforced' | 'misconfigured' };

async function solveBuiltinChallenge(isCancelled: () => boolean): Promise<string | null> {
  const started = Date.now();
  const res = await fetch('/api/bot-challenge', { cache: 'no-store' });
  if (!res.ok) return null;
  const data = (await res.json()) as ChallengePayload;
  if (data.mode === 'dev-skip') return 'dev-no-turnstile';
  if (data.mode !== 'builtin') return null;
  if (!window.crypto?.subtle) return null;

  const enc = new TextEncoder();
  const prefix = `${data.ts}.${data.nonce}.${data.ipHash}.`;
  let counter = 0;
  while (!isCancelled() && counter < 1_000_000) {
    const buf = await window.crypto.subtle.digest('SHA-256', enc.encode(`${prefix}${counter}`));
    if (hasZeroBits(new Uint8Array(buf), data.bits)) {
      const elapsed = Date.now() - started;
      if (elapsed < 340) {
        await new Promise((r) => setTimeout(r, 340 - elapsed));
      }
      if (isCancelled()) return null;
      return `v1.${data.ts}.${data.nonce}.${data.ipHash}.${counter}.${data.sig}`;
    }
    counter++;
  }
  return null;
}

/**
 * Form bot protection:
 * - When NEXT_PUBLIC_TURNSTILE_SITE_KEY is configured, renders the Cloudflare Turnstile widget.
 * - Otherwise runs the built-in silent challenge (/api/bot-challenge) plus an off-screen honeypot input so forms work
 *   natively on Vercel and Supabase without requiring a Cloudflare account.
 */
export function Turnstile({ onToken }: { onToken: (token: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const trap = useRef<HTMLInputElement>(null);
  const solvedToken = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!SITE_KEY) {
      solveBuiltinChallenge(() => cancelled)
        .then((tok) => {
          if (cancelled) return;
          solvedToken.current = tok;
          if (!trap.current?.value) {
            onToken(tok);
          }
        })
        .catch(() => {
          if (!cancelled) onToken(null);
        });
      return () => {
        cancelled = true;
      };
    }

    let id: string | null = null;
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile) return;
        id = window.turnstile.render(box.current, {
          sitekey: SITE_KEY,
          theme: 'light',
          callback: (t) => onToken(t),
          'expired-callback': () => onToken(null),
        });
      })
      .catch(() => onToken(null));
    return () => {
      cancelled = true;
      if (id && window.turnstile) window.turnstile.remove(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!SITE_KEY) {
    return (
      <div aria-hidden="true" className="sr-only">
        <label>
          Website
          <input
            ref={trap}
            type="text"
            name="company_website"
            tabIndex={-1}
            autoComplete="off"
            onChange={(e) => {
              onToken(e.target.value ? null : solvedToken.current);
            }}
          />
        </label>
      </div>
    );
  }
  return <div ref={box} className="min-h-[65px]" />;
}
