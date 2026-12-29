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

const SHORT: Record<SiteLocale, string> = { en: 'EN', km: 'ខ្មែរ', th: 'ไทย' };

/** The same choice in the header: a globe with the current language beside it, shortened on phones and left out under 390px. The phone's own list opens on tap. */
export function LanguageGlobe({ className = '' }: { className?: string }) {
  const { locale } = useSite();
  const t = useT();
  return (
    <span className={`relative h-9 min-w-9 flex-none items-center justify-center gap-1.5 rounded-full text-[14px] font-medium leading-none text-ink-soft transition-colors focus-within:ring-2 focus-within:ring-accent hover:text-ink ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-[18px] w-[18px]">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" />
      </svg>
      <span aria-hidden="true" lang={locale} className="hidden whitespace-nowrap min-[390px]:inline sm:hidden">{SHORT[locale]}</span>
      <span aria-hidden="true" lang={locale} className="hidden whitespace-nowrap sm:inline">{LOCALE_LABELS[locale]}</span>
      <select className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-[16px] opacity-0" aria-label={t('Language')} value={locale} onChange={(e) => chooseSiteLocale(e.target.value as SiteLocale)}>
        {SITE_LOCALES.map((l) => (
          <option key={l} value={l} lang={l}>{LOCALE_LABELS[l]}</option>
        ))}
      </select>
    </span>
  );
}
