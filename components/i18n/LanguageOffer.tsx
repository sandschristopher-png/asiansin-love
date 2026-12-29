'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { HTML_LANG, LOCALE_LABELS } from '@/lib/i18n/config';
import { localePath } from '@/lib/i18n/site';
import { chooseSiteLocale, useLanguageOffer, useSite } from '@/lib/i18n/siteClient';

/**
 * A slim strip under the header offering Khmer or Thai to a visitor who has not chosen a language. It is part of the page,
 * so it covers nothing and scrolls away. Either button is remembered, so it is shown until answered once.
 * It also keeps /km or /th in the address while the site is shown in that language, whatever link was followed.
 */
export function LanguageOffer() {
  const { locale } = useSite();
  const offer = useLanguageOffer();
  const pathname = usePathname();

  useEffect(() => {
    // Until the dictionary is in, <html lang> is already the new language and `locale` is not.
    if (document.documentElement.lang !== HTML_LANG[locale]) return;
    const { pathname: here, search, hash } = window.location;
    const want = localePath(here, locale);
    if (want !== here) window.history.replaceState(null, '', want + search + hash);
  }, [pathname, locale]);

  if (!offer) return null;
  return (
    <div role="region" aria-label="Language" className="bg-canvas">
      <div className="mx-auto flex max-w-[1160px] items-center justify-center gap-3 px-5 pt-2 text-[14px] text-ink-soft sm:px-8">
        <p className="min-w-0" lang={offer === 'th' ? 'th' : undefined}>
          {offer === 'km' ? <>View this page in <span lang="km">ខ្មែរ</span>?</> : 'ดูหน้านี้เป็นภาษาไทย?'}
        </p>
        <button type="button" lang={offer} className="btn-header flex-none" onClick={() => chooseSiteLocale(offer)}>{LOCALE_LABELS[offer]}</button>
        <button type="button" aria-label="Keep English" className="-mr-2 inline-flex h-9 w-9 flex-none items-center justify-center rounded-[8px] text-muted transition-colors hover:text-ink" onClick={() => chooseSiteLocale('en')}>
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="h-4 w-4"><path d="M4 4l8 8M12 4l-8 8" /></svg>
        </button>
      </div>
    </div>
  );
}
