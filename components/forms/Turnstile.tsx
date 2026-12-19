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
const FRESH_TOKEN_WINDOW_MS = 90 * 60 * 1000; // 90m (well inside the 2h server window)
const FOCUS_REFRESH_AGE_MS = 45 * 60 * 1000;

let scriptPromise: Promise<void> | null = null;
let inflightSolve: Promise<string | null> | null = null;
const consumedTokens = new Set<string>();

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

// Compact pure-JS SHA-256 fallback so embedded mobile WebViews without crypto.subtle still work 100%.
const K256 = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Fallback(ascii: string): Uint8Array {
  const len = ascii.length;
  const bitLen = len * 8;
  const totalLen = (((len + 9 + 63) >> 6) << 6);
  const msg = new Uint8Array(totalLen);
  for (let i = 0; i < len; i++) msg[i] = ascii.charCodeAt(i) & 0xff;
  msg[len] = 0x80;
  const view = new DataView(msg.buffer);
  view.setUint32(totalLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let off = 0; off < totalLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((v, idx) => outView.setUint32(idx * 4, v, false));
  return out;
}

type ChallengePayload =
  | { mode: 'builtin'; ts: number; nonce: string; ipHash: string; bits: number; sig: string }
  | { mode: 'dev-skip' | 'enforced' | 'misconfigured' };

function isBuiltinTokenFresh(token: string | null | undefined, maxAgeMs = FRESH_TOKEN_WINDOW_MS): token is string {
  if (!token || consumedTokens.has(token)) return false;
  if (token === 'dev-no-turnstile') return true;
  if (!token.startsWith('v1.')) return Boolean(SITE_KEY);
  const parts = token.split('.');
  if (parts.length !== 6) return false;
  const ts = Number(parts[1]);
  if (!Number.isFinite(ts)) return false;
  const age = Date.now() - ts;
  return age >= -30_000 && age < maxAgeMs;
}

async function fetchChallengeWithRetry(): Promise<ChallengePayload | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch('/api/bot-challenge', { cache: 'no-store' });
      if (res.ok) return (await res.json()) as ChallengePayload;
    } catch {
      // retry transient network blip
    }
    if (attempt < 2) await new Promise((r) => setTimeout(r, 220 * (attempt + 1)));
  }
  return null;
}

async function mintBuiltinToken(): Promise<string | null> {
  if (inflightSolve) return inflightSolve;
  inflightSolve = (async () => {
    try {
      const data = await fetchChallengeWithRetry();
      if (!data) return null;
      if (data.mode === 'dev-skip') return 'dev-no-turnstile';
      if (data.mode !== 'builtin') return null;

      const prefix = `${data.ts}.${data.nonce}.${data.ipHash}.`;
      const canSubtle = typeof window !== 'undefined' && Boolean(window.crypto?.subtle);

      if (canSubtle) {
        try {
          const enc = new TextEncoder();
          const BATCH = 16;
          for (let base = 0; base < 500_000; base += BATCH) {
            const digests = await Promise.all(
              Array.from({ length: BATCH }, (_, j) => window.crypto.subtle.digest('SHA-256', enc.encode(`${prefix}${base + j}`)))
            );
            for (let j = 0; j < BATCH; j++) {
              if (hasZeroBits(new Uint8Array(digests[j]), data.bits)) {
                return `v1.${data.ts}.${data.nonce}.${data.ipHash}.${base + j}.${data.sig}`;
              }
            }
          }
        } catch {
          // Fall through to pure-JS SHA-256 below
        }
      }

      for (let counter = 0; counter < 500_000; counter++) {
        if (hasZeroBits(sha256Fallback(`${prefix}${counter}`), data.bits)) {
          return `v1.${data.ts}.${data.nonce}.${data.ipHash}.${counter}.${data.sig}`;
        }
      }
      return null;
    } finally {
      inflightSolve = null;
    }
  })();
  return inflightSolve;
}

/**
 * Guarantees a fresh bot-check token right when a form is submitted:
 * - Returns `currentToken` immediately (0ms) if it is already present and fresh.
 * - Otherwise awaits an in-flight solve or mints a fresh token on the spot so fast clicks, stale tabs,
 *   autofill extensions, and transient network hiccups never block a real person from posting.
 */
export async function ensureBotToken(currentToken: string | null | undefined): Promise<string | null> {
  if (SITE_KEY) return currentToken ?? null;
  if (isBuiltinTokenFresh(currentToken)) {
    if (currentToken.startsWith('v1.')) consumedTokens.add(currentToken);
    return currentToken;
  }
  const fresh = await mintBuiltinToken();
  if (fresh && fresh.startsWith('v1.')) consumedTokens.add(fresh);
  return fresh;
}

/**
 * Form bot protection:
 * - When NEXT_PUBLIC_TURNSTILE_SITE_KEY is configured, renders the Cloudflare Turnstile widget.
 * - Otherwise pre-solves a silent cryptographic challenge (/api/bot-challenge) with zero autofill-sensitive inputs
 *   and automatically refreshes stale tokens when returning to an open tab.
 */
export function Turnstile({ onToken }: { onToken: (token: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const currentRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!SITE_KEY) {
      const refreshIfNeeded = (force = false) => {
        if (!force && isBuiltinTokenFresh(currentRef.current, FOCUS_REFRESH_AGE_MS)) return;
        mintBuiltinToken()
          .then((tok) => {
            if (cancelled || !tok) return;
            currentRef.current = tok;
            onToken(tok);
          })
          .catch(() => {});
      };

      refreshIfNeeded(true);

      const onFocusOrVisible = () => {
        if (document.visibilityState === 'visible') refreshIfNeeded(false);
      };
      window.addEventListener('focus', onFocusOrVisible);
      document.addEventListener('visibilitychange', onFocusOrVisible);

      return () => {
        cancelled = true;
        window.removeEventListener('focus', onFocusOrVisible);
        document.removeEventListener('visibilitychange', onFocusOrVisible);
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

  if (!SITE_KEY) return null;
  return <div ref={box} className="min-h-[65px]" />;
}
