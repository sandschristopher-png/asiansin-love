/**
 * Translations for the live site. The English sentence in the code is the key, and messages/site/<locale>.json holds one
 * translation per sentence. A sentence with no usable translation is shown in English, so a raw key or a blank can never
 * reach the page. The dotted-key dictionaries in messages/*.json belong to the archived screens and are not used here.
 *
 *   siteText(site, 'Open meetups in {city}', { city: 'Bangkok' })
 *
 * Where one English word needs two translations, add a note after "||": 'May||short'. The note is never shown.
 * Nothing here touches the browser or React, so scripts/test-i18n-site.mjs can load it.
 */
import { LOCALES } from './config';

/** The languages a visitor can pick, in the order the picker lists them. The other scaffolded locales are not offered yet. */
export const SITE_LOCALES = ['en', 'km', 'th'] as const satisfies readonly (typeof LOCALES)[number][];
export type SiteLocale = (typeof SITE_LOCALES)[number];
export const isSiteLocale = (v: unknown): v is SiteLocale => (SITE_LOCALES as readonly unknown[]).includes(v);

/** Khmer and Thai pages live at /km/... and /th/...; proxy.ts serves the same page there. English has no prefix. */
type Translated = Exclude<SiteLocale, 'en'>;
const PREFIX = /^\/(km|th)(?=\/|$)/;
/** Staff pages and server routes have one address only. */
const UNPREFIXED = /^\/(?:admin|api|auth)(?:\/|$)/;

/** "/km/cities" -> km and "/cities". Everything else is returned as it is. */
export function splitLocale(pathname: string): { locale: Translated | null; path: string } {
  const locale = PREFIX.exec(pathname)?.[1] as Translated | undefined;
  const path = locale ? pathname.slice(locale.length + 1) || '/' : pathname;
  return locale && !UNPREFIXED.test(path) ? { locale, path } : { locale: null, path: pathname };
}

/** The address of the same page in `locale`. */
export function localePath(pathname: string, locale: SiteLocale): string {
  const { path } = splitLocale(pathname);
  return locale === 'en' || UNPREFIXED.test(path) ? path : `/${locale}${path === '/' ? '' : path}`;
}

/**
 * The language to offer a visitor who has not chosen one: Khmer or Thai when the browser asks for it (the higher ranked of
 * the two), else by country. Most phones in Cambodia and Thailand list English, so English alone does not rule it out.
 */
export function offerFor(acceptLanguage: string | null, country: string | null): Translated | null {
  const asked = (acceptLanguage ?? '')
    .split(',')
    .map((part) => ({ tag: part.trim().toLowerCase().split(/[-;]/)[0], q: Number(/;\s*q=([\d.]+)/.exec(part)?.[1] ?? 1) }))
    .filter((l) => (l.tag === 'km' || l.tag === 'th') && l.q > 0)
    .sort((a, b) => b.q - a.q)[0];
  if (asked) return asked.tag as Translated;
  return country === 'KH' ? 'km' : country === 'TH' ? 'th' : null;
}

export type SiteDict = Readonly<Record<string, string>>;
export type SiteVars = Readonly<Record<string, string | number>>;
export interface Site {
  locale: SiteLocale;
  /** null in English, and until a dictionary has arrived. */
  dict: SiteDict | null;
}
export const ENGLISH: Site = { locale: 'en', dict: null };

/** What a sentence must keep in every language: its {placeholders} and its <slots>. */
export const siteTokens = (s: string) => (s.match(/\{\w+\}|<\/?\w+>/g) ?? []).sort().join(' ');
const bare = (key: string) => key.split('||')[0];
const fill = (s: string, vars?: SiteVars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (Object.hasOwn(vars, k) ? String(vars[k]) : m)) : s);

/** The translation, or null when it is missing, blank or has lost a placeholder. */
function find(dict: SiteDict, key: string): string | null {
  const hit = Object.hasOwn(dict, key) ? dict[key] : undefined;
  return typeof hit === 'string' && hit.trim() !== '' && siteTokens(hit) === siteTokens(bare(key)) ? hit : null;
}

const TIME = String.raw`(\d{1,2})(?::(\d{2}))?`;
const RANGE = new RegExp(`^${TIME}(?: (AM|PM))? to ${TIME} (AM|PM)$`);
const CLOCK = new RegExp(`^${TIME} (AM|PM)$`);
const DAY = /^(?:(Sun|Mon|Tue|Wed|Thu|Fri|Sat) )?(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/;
const MONTH = /^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/;
/** Labels the server puts before the reason a text was refused. */
const LABELLED = /^(Name|Intro|Title|Note|Place): (.+)$/;

/** Khmer and Thai write clock times on the 24-hour clock. */
function clock(h: string, min: string | undefined, half: string): string {
  return `${(Number(h) % 12) + (half === 'PM' ? 12 : 0)}:${min ?? '00'}`;
}

/** Text the shared helpers have already put together in English (lib/board/format.ts and others), or null. */
function formatted(dict: SiteDict, s: string): string | null {
  const day = DAY.exec(s);
  if (day) {
    const [, weekday, date, month] = day;
    const parts = [weekday && find(dict, weekday), date, find(dict, `${month}||short`)];
    return (weekday && !parts[0]) || !parts[2] ? null : parts.filter(Boolean).join(' ');
  }
  const month = MONTH.exec(s);
  if (month) {
    const name = find(dict, month[1]);
    return name && `${name} ${month[2]}`;
  }
  const range = RANGE.exec(s);
  if (range) {
    const line = find(dict, '{from} to {to}');
    // "12 to 5 PM": the first half shares the second one's AM or PM.
    return line && fill(line, { from: clock(range[1], range[2], range[3] ?? range[6]), to: clock(range[4], range[5], range[6]) });
  }
  const at = CLOCK.exec(s);
  if (at) return clock(at[1], at[2], at[3]);
  const both = /^([^,]+), (.+)$/.exec(s);
  if (both && DAY.test(both[1]) && RANGE.test(both[2])) {
    const [d, r] = [formatted(dict, both[1]), formatted(dict, both[2])];
    return d && r && `${d}, ${r}`;
  }
  const labelled = LABELLED.exec(s);
  if (labelled) {
    const [name, reason] = [find(dict, labelled[1]), find(dict, labelled[2])];
    return name && reason && `${name}: ${reason}`;
  }
  // "3 going (up to 6)" is looked up as "{n} going (up to {n2})".
  const numbers: Record<string, string> = {};
  let i = 0;
  const key = s.replace(/\d+/g, (d) => {
    const name = `n${++i === 1 ? '' : i}`;
    numbers[name] = d;
    return `{${name}}`;
  });
  const line = i > 0 ? find(dict, key) : null;
  return line && fill(line, numbers);
}

/** `text` in the visitor's language, or in English. Never throws, never blank. */
export function siteText(site: Site, text: string, vars?: SiteVars): string {
  const english = bare(text);
  if (!site.dict) return fill(english, vars);
  return fill(find(site.dict, text) ?? formatted(site.dict, english) ?? english, vars);
}

export type SitePart = { text: string; slot?: string };

/** Splits 'Read our <terms>Terms</terms>.' into plain text and named slots, for links and bold words inside a sentence. */
export function siteParts(s: string): SitePart[] {
  const parts: SitePart[] = [];
  let from = 0;
  for (const m of s.matchAll(/<(\w+)>(.*?)<\/\1>/g)) {
    if (m.index > from) parts.push({ text: s.slice(from, m.index) });
    parts.push({ text: m[2], slot: m[1] });
    from = m.index + m[0].length;
  }
  if (from < s.length) parts.push({ text: s.slice(from) });
  return parts;
}
