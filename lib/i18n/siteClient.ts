'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { LOCALE_COOKIE, LOCALE_MAX_AGE, HTML_LANG } from './config';
import { ENGLISH, isSiteLocale, siteText, type Site, type SiteDict, type SiteLocale, type SiteVars } from './site';

/** Downloaded only by visitors who use that language. */
const LOAD: Record<Exclude<SiteLocale, 'en'>, () => Promise<{ default: SiteDict }>> = {
  km: () => import('@/messages/site/km.json'),
  th: () => import('@/messages/site/th.json'),
  fil: () => import('@/messages/site/fil.json'),
};

let site: Site = ENGLISH;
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

function subscribe(l: () => void) {
  listeners.add(l);
  if (!started) {
    started = true;
    // EarlyState has already worked out the language and put it on <html>.
    const { lang } = root();
    if (isSiteLocale(lang) && lang !== 'en') void apply(lang);
  }
  return () => void listeners.delete(l);
}
const snapshot = () => site;
const serverSnapshot = () => ENGLISH;

/** The visitor's own choice, kept for a year on this browser. English is remembered too, so it wins over the phone's language. */
export function chooseSiteLocale(locale: SiteLocale): void {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_MAX_AGE}; samesite=lax${window.location.protocol === 'https:' ? '; secure' : ''}`;
  void apply(locale);
}

export const useSite = () => useSyncExternalStore(subscribe, snapshot, serverSnapshot);

/** `t('Open meetups in {city}', { city })` for attributes and joined text. Between tags, use <T> (components/i18n/T.tsx). */
export function useT() {
  const s = useSite();
  return useCallback((text: string, vars?: SiteVars) => siteText(s, text, vars), [s]);
}

/** For code outside React, such as the one place that hands server errors to the forms (lib/client/api.ts). */
export const tNow = (text: string) => siteText(site, text);
