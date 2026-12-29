import type { CookieOptions } from '@supabase/ssr';

/**
 * Sign-in cookies. Page scripts can never read them (HttpOnly), they travel over HTTPS only, and other sites cannot send
 * them with a form or fetch (Lax still lets a sign-in link or Google bring the member back). Only the server sets them.
 */
export const SESSION_COOKIE = { path: '/', httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' } as const;

/** Says only "signed in", so the shared pages can show the right links. It unlocks nothing: the server checks the session. */
export const MEMBER_COOKIE = 'mia_member';
export const MEMBER_COOKIE_OPTIONS = { ...SESSION_COOKIE, httpOnly: false, maxAge: 400 * 86_400 } as const;

/** The language cookie of an earlier version, removed on the next visit. Its successor mia_lang holds the language choice (lib/i18n). */
export const RETIRED_COOKIES = ['NEXT_LOCALE'] as const;

const SESSION = /^sb-.+-auth-token(\.\d+)?$/;
export const isSessionCookie = (name: string) => SESSION.test(name);

/** The one-time code check for a sign-in that has started lasts an hour, not 400 days. Deletions stay deletions. */
export function cookieOptions(name: string, options: CookieOptions = {}): CookieOptions {
  const o = { ...options, ...SESSION_COOKIE };
  return name.endsWith('-code-verifier') && o.maxAge ? { ...o, maxAge: 3600 } : o;
}
