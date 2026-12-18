import Link from 'next/link';
import { Wordmark } from '@/components/site/Wordmark';
import { MARKETS } from '@/lib/markets';
import { SUPPORT_EMAIL } from '@/lib/support';

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  { title: 'Cities', links: MARKETS.map((m) => ({ href: `/cities/${m.slug}`, label: m.name })) },
  {
    title: 'Board',
    links: [
      { href: '/meetups', label: "This week's board" },
      { href: '/meetups/new', label: 'Post a meetup' },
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

/** The editorial disclaimer. It appears here, in the footer, and nowhere else on the site. */
export const EDITORIAL_NOTE =
  'Camille is our editorial host, not a member. Everyone you meet here posted their own Intro Card and agreed to meet at public places.';

/** Open multi-column footer on the ground, anchored by the wordmark, opening with the house rules and the one disclaimer. */
export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-canvas">
      {/* House rules and the editorial note: plain tracked text on the surface, one hairline below. No box. */}
      <div className="mx-auto max-w-[1120px] px-5 pt-10 sm:px-6 lg:px-8">
        <div className="ledger-row space-y-3 pb-6">
          <ul className="meta flex flex-wrap items-center gap-x-3 gap-y-1.5 text-ink-soft" aria-label="House rules">
            {['Members 18+', 'Public places only', 'No payments between members', 'Host-moderated'].map((t, i) => (
              <li key={t} className="flex items-center gap-x-3">
                {i > 0 && <span aria-hidden>·</span>}
                {t}
              </li>
            ))}
          </ul>
          <p className="max-w-[720px] text-[13px] leading-relaxed text-muted">{EDITORIAL_NOTE}</p>
        </div>
      </div>
      <div className="mx-auto grid max-w-[1120px] gap-10 px-4 sm:px-6 lg:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr] py-12 md:py-16">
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
            <h2 className="meta mb-3 text-muted">{c.title}</h2>
            <ul className="space-y-2">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-ink underline-offset-4 hover:text-accent-strong hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-hairline">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-2 px-4 sm:px-6 lg:px-8 py-5 text-xs text-muted md:flex-row md:items-center md:justify-between">
          <span className="num">&copy; {new Date().getFullYear()} Meet in Asia | meetin.asia</span>
          <span>No solicitation. Report anything off to the host or to us.</span>
        </div>
      </div>
    </footer>
  );
}
