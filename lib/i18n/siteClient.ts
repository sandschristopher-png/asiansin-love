'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { LOCALE_COOKIE, LOCALE_MAX_AGE, HTML_LANG } from './config';
import { usePathname } from 'next/navigation';
import { hasSession } from '@/lib/client/useSignedIn';
import { ENGLISH, isSiteLocale, siteText, splitLocale, type Site, type SiteDict, type SiteLocale, type SiteVars } from './site';

/** Downloaded only by visitors who use that language. */
const LOAD: Record<Exclude<SiteLocale, 'en'>, () => Promise<{ default: SiteDict }>> = {
  km: () => import('@/messages/site/km.json'),
  th: () => import('@/messages/site/th.json'),
};

let site: Site = ENGLISH;
let offer: Exclude<SiteLocale, 'en'> | null = null;
let started = false;
let turn = 0;
const listeners = new Set<() => void>();
const root = () => document.documentElement;
/** globals.css keeps the page blank while this is set (components/site/EarlyState.tsx). The text is already swapped by then. */
const reveal = () => requestAnimationFrame(() => root().removeAttribute('data-lang-pending'));

async function apply(locale: SiteLocale): Promise<void> {
  const mine = ++turn;
  let next: Site = ENGLISH;
  try {
    if (locale !== 'en') next = { locale, dict: (await LOAD[locale]()).default };
  } catch {
    // The download failed: the page stays in English.
  }
  // A quicker second choice wins.
  if (mine !== turn) return;
  site = next;
  root().lang = HTML_LANG[next.locale];
  listeners.forEach((l) => l());
  reveal();
}

const hasChosen = () => new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=(?:en|km|th)(?:;|$)`).test(document.cookie);

/** Nothing saved on this browser: use the member's own setting, or show the banner (app/api/language). */
async function askOffer(): Promise<void> {
  const r = await fetch('/api/language', { cache: 'no-store', signal: AbortSignal.timeout(4000) })
    .then((res) => (res.ok ? (res.json() as Promise<{ saved?: SiteLocale; offer?: typeof offer }>) : null))
    .catch(() => null);
  if (!r || hasChosen()) return;
  if (r.saved) return remember(r.saved);
  offer = r.offer ?? null;
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!started) {
    started = true;
    // EarlyState has already worked out the language and put it on <html>.
    const { lang } = root();
    if (isSiteLocale(lang) && lang !== 'en') void apply(lang);
    else if (!hasChosen()) void askOffer();
  }
  return () => void listeners.delete(l);
}
const snapshot = () => site;
const serverSnapshot = () => ENGLISH;

/** Kept for a year on this browser. English is remembered too, so the banner does not come back. */
function remember(locale: SiteLocale): void {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_MAX_AGE}; samesite=lax${window.location.protocol === 'https:' ? '; secure' : ''}`;
  offer = null;
  listeners.forEach((l) => l());
  void apply(locale);
}

/** The visitor's own choice, also saved to the profile of a signed-in member so it follows them to another device. */
export function chooseSiteLocale(locale: SiteLocale): void {
  remember(locale);
  if (!hasSession()) return;
  void fetch('/api/language', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ locale }), keepalive: true }).catch(() => {});
}

/** The language the banner offers, or null. */
export const useLanguageOffer = () => useSyncExternalStore(subscribe, () => offer, () => null);

/** The page's path without /km or /th, the same on the server and in the browser. */
export const useSitePath = () => splitLocale(usePathname() || '/').path;

export const useSite = () => useSyncExternalStore(subscribe, snapshot, serverSnapshot);

/** `t('Open meetups in {city}', { city })` for attributes and joined text. Between tags, use <T> (components/i18n/T.tsx). */
export function useT() {
  const s = useSite();
  return useCallback((text: string, vars?: SiteVars) => siteText(s, text, vars), [s]);
}

/** For code outside React, such as the one place that hands server errors to the forms (lib/client/api.ts). */
export const tNow = (text: string) => siteText(site, text);
