/**
 * Public pages are one saved copy for everyone, so their HTML shows the signed-out links and the unfiltered board. This
 * runs before anything is drawn and marks <html> when that is not what this visitor will see, so .auth-pending and
 * .filter-pending (globals.css) keep those parts blank for a moment instead of flashing the wrong ones.
 *
 * The saved copy is in English. This also picks the language: the footer choice (mia_lang), or else the first of the
 * browser's languages the site has. For Khmer, Thai and Filipino it sets <html lang> and data-lang-pending, which holds the
 * text back until its dictionary is in (lib/i18n/siteClient.ts), for 1.5 seconds at most.
 */
export const SCRIPT = `(function(){var h=document.documentElement;if(/(?:^|;\\s*)(?:mia_member|sb-[^=;]+-auth-token(?:\\.\\d+)?)=/.test(document.cookie))h.setAttribute('data-member','');if(/[?&](?:city|slot)=/.test(location.search))h.setAttribute('data-filtered','');var p=(/(?:^|;\\s*)mia_lang=(\\w+)/.exec(document.cookie)||[])[1],n=[p].concat(navigator.languages||[navigator.language]),l;for(var i=0;i<n.length&&!l;i++){var c=String(n[i]||'').toLowerCase().split(/[-_]/)[0];if(c==='tl')c='fil';if(/^(en|km|th|fil)$/.test(c))l=c}if(l&&l!=='en'){h.lang=l;h.setAttribute('data-lang-pending','')}})()`;

export function EarlyState() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
