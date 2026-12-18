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

/** Warm sand multi-column footer anchored by the wordmark lockup, opening with the one house-rules band. */
export function SiteFooter() {
  return (
    <footer className="border-t border-black/[0.05] bg-[#F3EFE8]">
      {/* One quiet band for every safety and host note on the site: nothing like it anywhere else. */}
      <div className="mx-auto max-w-[1120px] px-5 pt-10 sm:px-6 lg:px-8">
        <ul className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[24px] bg-white/80 px-6 py-5 text-[13px] text-muted" aria-label="House rules">
          {['Members 18+', 'Public places only', 'No payments between members', 'Host-moderated', 'Photos: Camille, our editorial host, not a member'].map((t, i) => (
            <li key={t} className="flex items-center gap-x-3">
              {i > 0 && <span aria-hidden className="text-hairline-strong">·</span>}
              {t}
            </li>
          ))}
        </ul>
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
      <div className="border-t border-black/[0.06]">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-2 px-4 sm:px-6 lg:px-8 py-5 text-xs text-muted md:flex-row md:items-center md:justify-between">
          <span className="num">&copy; {new Date().getFullYear()} Meet in Asia | meetin.asia</span>
          <span>No solicitation. Report anything off to the host or to us.</span>
        </div>
      </div>
    </footer>
  );
}
