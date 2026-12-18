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
        <h2 className="display text-[24px] font-semibold text-ink md:text-[30px]">{title}</h2>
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

/** One accent word per major heading: Newsreader italic in #355E54, or #C3DBC5 tea green over the dark scrim and ink band. */
export function Accent({ children, onDark = false }: { children: ReactNode; onDark?: boolean }) {
  const tone = onDark ? 'hero-accent' : 'text-accent-strong';
  return (
    <span className={`font-accent text-[1.08em] font-normal italic tracking-[-0.01em] ${tone}`}>
      {children}
    </span>
  );
}

/** 11px uppercase eyebrow, tracked 0.14em, tabular figures. `onDark` is #E8DCB9 over a dark scrim or the ink band. */
export function Eyebrow({ children, onDark = false, className = '' }: { children: ReactNode; onDark?: boolean; className?: string }) {
  return (
    <p className={`num text-[11px] font-semibold uppercase tracking-[0.14em] ${onDark ? 'text-wash' : 'text-accent-strong'} ${className}`}>
      {children}
    </p>
  );
}
