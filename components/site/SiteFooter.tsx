import Link from 'next/link';
import { Wordmark } from '@/components/site/Wordmark';
import { MARKETS } from '@/lib/markets';
import { SUPPORT_EMAIL } from '@/lib/support';

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  { title: 'Cities', links: MARKETS.map((m) => ({ href: `/cities/${m.slug}`, label: m.name })) },
  {
    title: 'Board',
    links: [
      { href: '/tables', label: 'Open tables' },
      { href: '/map', label: 'Spot map' },
      { href: '/tables/new', label: 'Open a table' },
      { href: '/plus', label: 'Local Pass' },
    ],
  },
  {
    title: 'Trust',
    links: [
      { href: '/safety', label: 'Safety' },
      { href: '/terms', label: 'Terms' },
      { href: '/privacy', label: 'Privacy' },
      { href: '/delete-account', label: 'Delete account' },
      { href: '/contact', label: 'Contact' },
    ],
  },
];

/** #F7F7F7 multi-column footer anchored by the wordmark lockup. */
export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-mist">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-6">
        <div className="space-y-3">
          <Wordmark />
          <p className="max-w-[300px] text-sm leading-relaxed text-ink-soft">
            A weekly city board for public coffee meetups and small-group hangouts in Cebu City, Manila and Phnom Penh. 18+.
          </p>
          <p className="text-sm text-ink-soft">
            Support: <a className="link" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </p>
        </div>
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted">{c.title}</h2>
            <ul className="space-y-2">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-ink hover:text-accent-strong">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-hairline">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-5 text-xs text-muted md:flex-row md:items-center md:justify-between md:px-6">
          <span className="num">&copy; {new Date().getFullYear()} Meet in Asia | meetin.asia</span>
          <span>Public places only. No payments between members. No solicitation.</span>
        </div>
      </div>
    </footer>
  );
}
