import type { BoardCounts as Counts } from '@/lib/board/types';
import { plural } from '@/lib/board/format';

/** "3 meetups open this week | 8 people around" in tabular numerals. */
export function BoardCounts({ counts, className = '' }: { counts: Counts; className?: string }) {
  return (
    <p className={`mono flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink ${className}`}>
      <span className="flex items-center gap-1.5">
        <span className="live-dot" aria-hidden />
        {plural(counts.tables_open, 'meetup', 'meetups')} open this week
      </span>
      <span className="text-hairline-strong" aria-hidden>
        |
      </span>
      <span>{plural(counts.people_around, 'person', 'people')} around</span>
    </p>
  );
}
