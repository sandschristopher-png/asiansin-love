/**
 * Public pages are one saved copy for everyone, so their HTML shows the signed-out links and the unfiltered board. This
 * runs before anything is drawn and marks <html> when that is not what this visitor will see, so .auth-pending and
 * .filter-pending (globals.css) keep those parts blank for a moment instead of flashing the wrong ones.
 */
const SCRIPT = `(function(){var h=document.documentElement;if(/(?:^|;\\s*)(?:mia_member|sb-[^=;]+-auth-token(?:\\.\\d+)?)=/.test(document.cookie))h.setAttribute('data-member','');if(/[?&](?:city|slot)=/.test(location.search))h.setAttribute('data-filtered','')})()`;

export function EarlyState() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
