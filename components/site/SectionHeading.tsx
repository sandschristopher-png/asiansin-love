import Link from 'next/link';

export function SectionHeading({
  eyebrow,
  title,
  lead,
  action,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  /** `primary` makes it the page's one solid button; use it on at most one heading per page. */
  action?: { href: string; label: string; primary?: boolean };
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="max-w-[640px] space-y-2">
        {eyebrow && <p className="mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-strong">{eyebrow}</p>}
        <h2 className="text-[26px] font-semibold leading-tight md:text-[30px]">{title}</h2>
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
      <p className="mx-auto max-w-[1200px] px-4 py-2 text-xs text-accent-strong md:px-6">
        Preview data: {what} shown because no database is connected (BOARD_PREVIEW_FIXTURES=1).
      </p>
    </div>
  );
}
