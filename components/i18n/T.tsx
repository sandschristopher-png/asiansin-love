'use client';

import Link from 'next/link';
import { siteParts, siteText, type SiteVars } from '@/lib/i18n/site';
import { useSite } from '@/lib/i18n/siteClient';

/** How a <name>…</name> part of the sentence is drawn: a link with an href, otherwise a span. */
export type Slot = { href?: string; className?: string };

/**
 * One sentence in the visitor's language, with no element of its own. It also works inside server components, so saved
 * public pages stay one copy for everyone.
 *
 *   <T>Post a meetup</T>
 *   <T tr={{ city: market.name }}>{'Open meetups in {city}'}</T>          `tr` values are translated too (a list is joined with commas)
 *   <T vars={{ name }}>{'Hosted by {name}'}</T>                           `vars` are shown as they are
 *   <T slots={{ terms: { href: '/terms', className: 'link' } }}>{'Details in our <terms>Terms</terms>.'}</T>
 */
export function T({ children, vars, tr, slots }: { children: string; vars?: SiteVars; tr?: Readonly<Record<string, string | readonly string[]>>; slots?: Readonly<Record<string, Slot>> }) {
  const site = useSite();
  const all = tr ? { ...vars, ...Object.fromEntries(Object.entries(tr).map(([k, v]) => [k, [v].flat().map((x) => siteText(site, x)).join(', ')])) } : vars;
  if (!slots) return <>{siteText(site, children, all)}</>;
  // Split first and fill after, so a member's name can never be read as a slot.
  return (
    <>
      {siteParts(siteText(site, children)).map((p, i) => {
        const text = all ? p.text.replace(/\{(\w+)\}/g, (m, k: string) => (Object.hasOwn(all, k) ? String(all[k]) : m)) : p.text;
        const slot = p.slot ? slots[p.slot] : undefined;
        if (!slot) return text;
        if (slot.href) return <Link key={i} href={slot.href} className={slot.className}>{text}</Link>;
        return <span key={i} className={slot.className}>{text}</span>;
      })}
    </>
  );
}
