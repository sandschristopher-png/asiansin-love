'use client';

import { useRouter } from 'next/navigation';

/** The plan-type filter as one quiet squared select at the end of the board's filter row (instead of a row of chips). */
export function PlanSelect({ options, value }: { options: { value: string; label: string; href: string }[]; value: string }) {
  const router = useRouter();
  return (
    <label className="flex min-h-[44px] flex-none items-center gap-2 text-[13px] font-medium text-muted">
      <span className="sr-only sm:not-sr-only">Plan</span>
      <select
        className="field !h-10 !min-h-0 !w-auto !py-0 pr-8 text-[14px] font-semibold text-ink"
        value={value}
        onChange={(e) => {
          const o = options.find((x) => x.value === e.target.value);
          if (o) router.push(o.href, { scroll: false });
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
