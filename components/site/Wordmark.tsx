import Link from 'next/link';

/**
 * Wordmark (header and footer): lowercase "meet in asia." in Plus Jakarta Sans Bold (700) at 19px / 20px from sm,
 * -0.03em tracking, leading-none, #0D1B1E ink, with only the final period in #355E54. No square mark, badge, border,
 * gradient or shadow. Screen readers hear the brand name as written everywhere else: "Meet in Asia".
 */
export function Wordmark({ href = '/', size = 'md', className = '' }: { href?: string | null; size?: 'md' | 'lg'; className?: string }) {
  const text = size === 'lg' ? 'text-[22px]' : 'text-[19px] sm:text-[20px]';
  const inner = (
    <span className={`inline-flex items-center font-sans ${text} font-bold leading-none tracking-[-0.03em] text-[#0D1B1E] ${className}`}>
      <span aria-hidden>
        meet in asia<span className="text-[#355E54]">.</span>
      </span>
      <span className="sr-only">Meet in Asia</span>
    </span>
  );
  if (!href) return inner;
  return (
    <Link href={href} aria-label="Meet in Asia home" className="inline-flex rounded-[6px] py-1">
      {inner}
    </Link>
  );
}
