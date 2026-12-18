import Link from 'next/link';
import type { ReactNode } from 'react';

/** The one Newsreader italic accent word a major heading carries (in #326273, like the hero's "coffee"). */
export function Accent({ children }: { children: ReactNode }) {
  return <span className="accent-word">{children}</span>;
}

/** Renders `title` with its first `accent` word set in the Newsreader italic accent. */
export function withAccent(title: string, accent?: string): ReactNode {
  if (!accent) return title;
  const at = title.indexOf(accent);
  if (at < 0) return title;
  return (
    <>
      {title.slice(0, at)}
      <Accent>{accent}</Accent>
      {title.slice(at + accent.length)}
    </>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  accent,
  lead,
  action,
  as: H = 'h2',
}: {
  eyebrow?: string;
  title: string;
  /** One word of `title` to set in the Newsreader italic accent. */
  accent?: string;
  lead?: string;
  /** `primary` makes it the page's one solid button; use it on at most one heading per page. */
  action?: { href: string; label: string; primary?: boolean };
  as?: 'h1' | 'h2';
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-[680px] space-y-3">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <H className={`heading-editorial text-ink ${H === 'h1' ? 'text-[34px] md:text-[48px]' : 'text-[28px] md:text-[36px]'}`}>{withAccent(title, accent)}</H>
        {lead && <p className="text-[15px] leading-relaxed text-ink-soft md:text-[16px]">{lead}</p>}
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
      <p className="mx-auto max-w-[1200px] px-4 py-2 text-xs text-accent-strong md:px-6">
        Preview data: {what} shown because no database is connected (BOARD_PREVIEW_FIXTURES=1).
      </p>
    </div>
  );
}
