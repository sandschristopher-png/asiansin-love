'use client';

import { LOCALE_LABELS } from '@/lib/i18n/config';
import { SITE_LOCALES, type SiteLocale } from '@/lib/i18n/site';
import { chooseSiteLocale, useSite, useT } from '@/lib/i18n/siteClient';

/** The language choice in the footer. Each language is listed in its own words, so it can be found from any other. */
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
