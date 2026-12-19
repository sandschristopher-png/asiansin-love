'use client';

import { useRouter } from 'next/navigation';

/** One quiet borderless pill select at the end of the board's filter row (the time-of-day filter on /meetups). */
export function PlanSelect({ options, value, label = 'Plan' }: { options: { value: string; label: string; href: string }[]; value: string; label?: string }) {
  const router = useRouter();
  return (
    <label className="flex min-h-[44px] flex-none items-center gap-2 text-[13px] font-medium text-muted">
      <span className="sr-only sm:not-sr-only">{label}:</span>
      <select
        className="h-9 cursor-pointer rounded-full border-0 bg-[#0D1B1E]/[0.045] px-4 text-[16px] font-semibold text-ink transition-[background-color,box-shadow] duration-200 hover:bg-[#0D1B1E]/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#355E54]/40 sm:text-[14px]"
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
