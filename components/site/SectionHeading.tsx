import Link from 'next/link';
import type { ReactNode } from 'react';

export function SectionHeading({
  eyebrow,
  title,
  lead,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  lead?: string;
  /** `primary` makes it the page's one solid button; use it on at most one heading per page. */
  action?: { href: string; label: string; primary?: boolean };
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="max-w-[640px] space-y-2">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink md:text-[26px]">{title}</h2>
        {lead && <p className="text-[15px] leading-relaxed text-ink-soft">{lead}</p>}
      </div>
      {action && (
        <Link href={action.href} className={`${action.primary ? 'btn-primary' : 'btn-secondary'} self-start md:self-auto`}>
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function PreviewNotice({ what = 'sample meetup cards' }: { what?: string }) {
  return (
    <div className="border-b border-hairline bg-accent-tint">
      <p className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8 py-2 text-xs text-accent-strong">
        Preview data: {what} shown because no database is connected (BOARD_PREVIEW_FIXTURES=1).
      </p>
    </div>
  );
}

/** One accent word per major heading: Newsreader italic in #326273 (a lighter teal on the night band for contrast). */
export function Accent({ children, onNight = false }: { children: ReactNode; onNight?: boolean }) {
  return (
    <span className={`font-accent text-[1.08em] font-normal italic tracking-[-0.01em] ${onNight ? 'text-[#9CC3C6]' : 'text-accent-strong'}`}>
      {children}
    </span>
  );
}

/** 11px uppercase eyebrow, tracked 0.14em, tabular figures. */
export function Eyebrow({ children, onNight = false, className = '' }: { children: ReactNode; onNight?: boolean; className?: string }) {
  return (
    <p className={`num text-[11px] font-semibold uppercase tracking-[0.14em] ${onNight ? 'text-[#9CC3C6]' : 'text-accent-strong'} ${className}`}>
      {children}
    </p>
  );
}
