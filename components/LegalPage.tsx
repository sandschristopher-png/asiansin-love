import React from 'react';
import Link from 'next/link';

export interface LegalSection {
  /** Optional anchor, so other pages can link straight to the section (for example /terms#cancellation). */
  id?: string;
  title: string;
  body: React.ReactNode;
}

const LEGAL_LINKS = [
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/safety', label: 'Safety' },
  { href: '/contact', label: 'Contact' },
  { href: '/delete-account', label: 'Delete account' },
];

/** Terms, Privacy and other policy pages: a flat editorial column with a numbered section list. */
export function LegalPage({
  eyebrow,
  title,
  intro,
  updated,
  sections,
}: {
  eyebrow: string;
  title: string;
  intro: React.ReactNode;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <div className="mx-auto grid max-w-[1100px] gap-10 px-4 py-10 md:grid-cols-[220px_1fr] md:px-6 md:py-14">
      <aside className="hidden md:block">
        <nav className="sticky top-24 space-y-1 text-sm" aria-label="Policy pages">
          {LEGAL_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="block rounded-[6px] px-2 py-1.5 text-ink-soft hover:bg-mist hover:text-ink">
              {l.label}
            </Link>
          ))}
        </nav>
      </aside>
      <article className="min-w-0 max-w-[720px]">
        <p className="num text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-strong">{eyebrow}</p>
        <h1 className="mt-2 text-[34px] font-semibold leading-tight tracking-[-0.02em]">{title}</h1>
        <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink-soft">{intro}</div>
        <p className="num mt-3 text-xs text-muted">Last updated {updated}</p>
        <div className="mt-8 divide-y divide-hairline border-t border-hairline">
          {sections.map((s, i) => (
            <section key={s.title} id={s.id} className="scroll-mt-24 py-6">
              <h2 className="text-lg font-semibold text-ink">
                <span className="num mr-2 text-accent-strong">{String(i + 1).padStart(2, '0')}</span>
                {s.title}
              </h2>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-soft [&_a]:font-semibold [&_a]:text-accent-strong [&_a]:underline [&_a]:decoration-ink/25 [&_a]:underline-offset-4 [&_a:hover]:decoration-ink [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
                {s.body}
              </div>
            </section>
          ))}
        </div>
        <nav className="mt-6 flex flex-wrap gap-4 text-sm font-semibold text-accent-strong md:hidden" aria-label="Policy pages">
          {LEGAL_LINKS.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
      </article>
    </div>
  );
}
