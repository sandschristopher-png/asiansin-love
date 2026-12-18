import Link from 'next/link';

/**
 * Wordmark: "Meet in Asia" in Plus Jakarta Sans Bold, -0.02em tracking, solid ink. Type only: no dot, badge, heart,
 * border, gradient or shadow.
 */
export function Wordmark({ href = '/', size = 'md', className = '' }: { href?: string | null; size?: 'md' | 'lg'; className?: string }) {
  const text = size === 'lg' ? 'text-[22px]' : 'text-[19px]';
  const inner = (
    <span className={`inline-flex items-center font-wordmark ${text} font-bold leading-none tracking-[-0.02em] text-ink ${className}`}>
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
