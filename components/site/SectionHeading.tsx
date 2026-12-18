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

/**
 * Preview-data notice (local and preview builds with BOARD_PREVIEW_FIXTURES=1 only). Kept out of the page flow: a small
 * collapsed tab pinned to the bottom-left corner, so the navbar meets the hero directly.
 */
export function PreviewNotice({ what = 'sample meetup cards' }: { what?: string }) {
  return (
    <details className="fixed bottom-3 left-3 z-50 max-w-[calc(100vw-1.5rem)] rounded-[6px] border border-hairline bg-white text-xs text-muted sm:max-w-[360px]">
      <summary className="flex min-h-[36px] cursor-pointer list-none items-center px-3 font-semibold text-ink [&::-webkit-details-marker]:hidden">
        Preview data
      </summary>
      <p className="border-t border-hairline px-3 py-2 leading-relaxed">
        Showing {what} because no database is connected (BOARD_PREVIEW_FIXTURES=1).
      </p>
    </details>
  );
}

/** One accent word per major heading: Newsreader italic in #326273 (a lighter teal on the night band for contrast). */
export function Accent({ children, onNight = false, luminous = false }: { children: ReactNode; onNight?: boolean; luminous?: boolean }) {
  const tone = luminous ? 'hero-accent' : onNight ? 'text-[#9CC3C6]' : 'text-accent-strong';
  return (
    <span className={`font-accent text-[1.08em] font-normal italic tracking-[-0.01em] ${tone}`}>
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
