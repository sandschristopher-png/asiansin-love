/**
 * Public pages are one saved copy for everyone, so their HTML shows the signed-out links and the unfiltered board. This
 * runs before anything is drawn and marks <html> when that is not what this visitor will see, so .auth-pending and
 * .filter-pending (globals.css) keep those parts blank for a moment instead of flashing the wrong ones.
 *
 * The saved copy is in English. This also picks the language: a /km or /th address, or else the saved choice (mia_lang).
 * Anyone else reads English and may be offered another language (LanguageOffer). For Khmer and Thai it sets <html lang> and data-lang-pending, which holds the
 * text back until its dictionary is in (lib/i18n/siteClient.ts), for 1.5 seconds at most.
 */
export const SCRIPT = `(function(){var h=document.documentElement;if(/(?:^|;\\s*)(?:mia_member|sb-[^=;]+-auth-token(?:\\.\\d+)?)=/.test(document.cookie))h.setAttribute('data-member','');if(/[?&](?:city|slot)=/.test(location.search))h.setAttribute('data-filtered','');var l=(/^\\/(km|th)(?=\\/|$)/.exec(location.pathname)||/(?:^|;\\s*)mia_lang=(km|th)(?:;|$)/.exec(document.cookie)||[])[1];if(l){h.lang=l;h.setAttribute('data-lang-pending','')}})()`;

export function EarlyState() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
