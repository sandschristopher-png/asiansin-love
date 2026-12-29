'use client';

import { LOCALE_LABELS } from '@/lib/i18n/config';
import { SITE_LOCALES, type SiteLocale } from '@/lib/i18n/site';
import { chooseSiteLocale, useSite, useT } from '@/lib/i18n/siteClient';

/** The language choice in the footer and the phone menu. Each language is listed in its own words, so it can be found from any other. */
export function LanguageSelect() {
  const { locale } = useSite();
  const t = useT();
  return (
    <span className="relative inline-block">
      <select className="field field-select w-auto" aria-label={t('Language')} value={locale} onChange={(e) => chooseSiteLocale(e.target.value as SiteLocale)}>
        {SITE_LOCALES.map((l) => (
          <option key={l} value={l} lang={l}>{LOCALE_LABELS[l]}</option>
        ))}
      </select>
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted">
        <path d="M4 6.25L8 10.25L12 6.25" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** The same choice in the header: up to lg a round button like the menu's, from lg a plain link like the ones beside it, with the current language. The ring is for the keyboard only:
 *  browsers count a tapped list as :focus-visible, so a tap or click is marked until the focus leaves or a key is pressed. */
export function LanguageGlobe({ className = '' }: { className?: string }) {
  const { locale } = useSite();
  const t = useT();
  return (
    <span
      onPointerDown={(e) => e.currentTarget.setAttribute('data-tapped', '')}
      onKeyDown={(e) => e.currentTarget.removeAttribute('data-tapped')}
      onBlur={(e) => e.currentTarget.removeAttribute('data-tapped')}
      className={`relative h-9 w-9 flex-none items-center justify-center rounded-full bg-ink/[0.05] text-[14px] font-medium leading-none text-ink transition-colors hover:bg-ink/[0.08] [&:not([data-tapped]):has(:focus-visible)]:ring-2 [&:not([data-tapped]):has(:focus-visible)]:ring-accent lg:w-auto lg:gap-1.5 lg:bg-transparent lg:text-ink-soft lg:hover:bg-transparent lg:hover:text-ink ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" />
      </svg>
      <span aria-hidden="true" lang={locale} className="hidden whitespace-nowrap lg:inline">{LOCALE_LABELS[locale]}</span>
      <select className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-[16px] opacity-0" aria-label={t('Language')} value={locale} onChange={(e) => chooseSiteLocale(e.target.value as SiteLocale)}>
        {SITE_LOCALES.map((l) => (
          <option key={l} value={l} lang={l}>{LOCALE_LABELS[l]}</option>
        ))}
      </select>
    </span>
  );
}
