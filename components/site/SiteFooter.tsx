import Link from 'next/link';
import { Wordmark } from '@/components/site/Wordmark';
import { MARKETS } from '@/lib/markets';
import { SUPPORT_EMAIL } from '@/lib/support';

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  { title: 'Cities', links: MARKETS.map((m) => ({ href: `/cities/${m.slug}`, label: m.name })) },
  {
    title: 'Board',
    links: [
      { href: '/meetups', label: 'Open meetups' },
      { href: '/meetups/new', label: 'Post a meetup' },
    ],
  },
  {
    title: 'More',
    links: [
      { href: '/faq', label: 'FAQ' },
      { href: '/safety', label: 'Safety' },
      { href: '/terms', label: 'Terms' },
      { href: '/privacy', label: 'Privacy' },
      { href: '/contact', label: 'Contact' },
    ],
  },
];

/** The editorial disclaimer. It appears here, in the footer, and nowhere else on the site. */
export const EDITORIAL_NOTE =
  'Example photos show our editorial host and guests, not real members.';

/** City photo credits, one format for every city on one quiet line (the source pages are linked on /cities). */
const PHOTO_CREDITS = MARKETS.filter((m) => m.imageCredit)
  .map((m) => `${m.name} by ${m.imageCredit!.author} (${m.imageCredit!.license})`)
  .join(' · ');

/**
 * Open multi-column footer on the soft band, anchored by the wordmark, with no rule above it and one quiet rule
 * above the credits strip. It opens with the house rules and the one editorial
 * disclaimer as plain sentences (no uppercase strip, no box, no hairline), and closes with the photo credits line.
 */
export function SiteFooter() {
  return (
    <footer className="band-soft">
      <div className="mx-auto max-w-[1160px] space-y-2 px-5 pt-10 sm:px-8">
        <p className="text-[14px] font-medium text-ink">18+, public places only, and no payments between members.</p>
        <p className="max-w-[720px] text-[13px] leading-relaxed text-muted">{EDITORIAL_NOTE}</p>
      </div>
      <div className="mx-auto grid max-w-[1160px] grid-cols-3 gap-x-4 gap-y-10 px-5 pt-8 pb-10 sm:gap-x-6 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:pt-10 md:pb-12">
        <div className="col-span-3 space-y-3 md:col-span-1">
          <Wordmark size="footer" />
          <p className="max-w-[300px] text-sm leading-relaxed text-ink-soft">
            Small public meetups and easy group hangouts across Metro Manila, Cebu City, Phnom Penh, and Bangkok.
          </p>
          <p className="text-sm text-ink-soft">
            Support: <a className="link" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </p>
        </div>
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <h2 className="mb-3 text-[13px] font-semibold text-ink">{c.title}</h2>
            <ul className="space-y-2">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-block py-1 text-sm text-ink underline-offset-4 hover:text-accent-strong hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto max-w-[1160px] px-5 pb-[max(2rem,env(safe-area-inset-bottom))] text-xs leading-relaxed text-muted sm:px-8">
        <div className="space-y-2 border-t border-hairline/50 pt-6">
          <p>City photos via Wikimedia Commons: {PHOTO_CREDITS}. <Link href="/cities#photo-credits" className="link">Sources and edits</Link></p>
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <span className="num">&copy; {new Date().getFullYear()} Meet in Asia | meetin.asia</span>
            <span>
              No solicitation. Report anything off to the host or email {SUPPORT_EMAIL}.{' '}
              <Link href="/delete-account" className="inline-block py-2 underline-offset-4 hover:text-ink hover:underline">Delete account</Link>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
