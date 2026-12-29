'use client';

import { PlanSelect } from '@/components/board/PlanSelect';
import { LOCALE_LABELS } from '@/lib/i18n/config';
import { SITE_LOCALES, type SiteLocale } from '@/lib/i18n/site';
import { chooseSiteLocale, useSite, useT } from '@/lib/i18n/siteClient';

/** Each language is listed in its own words, so it can be found from any other. */
const OPTIONS = SITE_LOCALES.map((l) => ({ value: l, label: LOCALE_LABELS[l], lang: l }));

/** The language choice in the phone menu, for rows too narrow for the globe: one chip per language, nothing to open. */
export function LanguageSelect() {
  const { locale } = useSite();
  const t = useT();
  return (
    <div role="group" aria-label={t('Language')} className="flex flex-wrap gap-2">
      {OPTIONS.map((o) => (
        <button key={o.value} type="button" lang={o.lang} className="chip" aria-pressed={o.value === locale} onClick={() => chooseSiteLocale(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** The same choice in the header, opening the site's own list (PlanSelect): up to lg a round button like the menu's, from lg a plain link like the ones beside it. */
export function LanguageGlobe({ className = '' }: { className?: string }) {
  const { locale } = useSite();
  const t = useT();
  return (
    <PlanSelect
      options={OPTIONS}
      value={locale}
      label={t('Language')}
      onPick={(l) => chooseSiteLocale(l as SiteLocale)}
      trigger={{
        wrapClassName: className,
        className:
          'inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-ink/[0.05] text-[14px] font-medium leading-none text-ink transition-colors hover:bg-ink/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:w-auto lg:gap-1.5 lg:rounded-[6px] lg:bg-transparent lg:text-ink-soft lg:hover:bg-transparent lg:hover:text-ink',
        caretClassName: 'ml-0.5 hidden lg:inline-block',
        content: (
          <>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" />
            </svg>
            <span lang={locale} className="hidden whitespace-nowrap lg:inline">{LOCALE_LABELS[locale]}</span>
          </>
        ),
      }}
    />
  );
}
