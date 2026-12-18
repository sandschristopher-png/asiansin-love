import Link from 'next/link';

/**
 * Wordmark (header and footer): a small #355E54 square mark, then "Meet in Asia" with natural spacing and a lowercase
 * "in", set in Hanken Grotesk Bold (700) at 19px / 20px from sm, -0.02em tracking, leading-none, #0D1B1E ink. No
 * badge, heart, border, gradient or shadow.
 */
export function Wordmark({ href = '/', size = 'md', className = '' }: { href?: string | null; size?: 'md' | 'lg'; className?: string }) {
  const text = size === 'lg' ? 'text-[22px]' : 'text-[19px] sm:text-[20px]';
  const inner = (
    <span className={`inline-flex items-center gap-2 font-wordmark ${text} font-bold leading-none tracking-[-0.02em] text-[#0D1B1E] ${className}`}>
      <span aria-hidden className="h-[9px] w-[9px] flex-none bg-[#355E54]" />
      Meet in Asia
    </span>
  );
  if (!href) return inner;
  return (
    <Link href={href} aria-label="Meet in Asia home" className="inline-flex rounded-[6px] py-1">
      {inner}
    </Link>
  );
}
