import { T } from '@/components/i18n/T';
import Link from 'next/link';

/** A plain upright section heading, an optional lead line and an optional action. No eyebrow, no accent word. */
export function SectionHeading({
  title,
  lead,
  action,
  as: Tag = 'h2',
}: {
  title: string;
  lead?: string;
  /** `primary` makes it the page's one solid button; use it on at most one heading per page. */
  action?: { href: string; label: string; primary?: boolean };
  as?: 'h1' | 'h2';
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="max-w-[640px] space-y-2">
        <Tag className="display text-[24px] font-bold text-ink md:text-[30px]"><T>{title}</T></Tag>
        {lead && <p className="text-[15px] leading-relaxed text-ink-soft"><T>{lead}</T></p>}
      </div>
      {action && (
        <Link href={action.href} className={`${action.primary ? 'btn-primary' : 'btn-secondary'} self-start md:self-auto`}>
          <T>{action.label}</T>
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
