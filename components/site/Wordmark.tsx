import Link from 'next/link';

/**
 * Wordmark: a small round mint dot, then "Meet in Asia" in title case, solid #111817 charcoal, set in Space Grotesk so
 * it stands apart from the Plus Jakarta Sans body copy. No heart, no two-tone split, no border, no gradient, no shadow.
 */
export function Wordmark({ href = '/', size = 'md', className = '' }: { href?: string | null; size?: 'md' | 'lg'; className?: string }) {
  const text = size === 'lg' ? 'text-[22px]' : 'text-[19px]';
  const mark = size === 'lg' ? 'h-[11px] w-[11px]' : 'h-[10px] w-[10px]';
  const inner = (
    <span className={`inline-flex items-center gap-2 font-wordmark ${text} font-bold leading-none tracking-[-0.035em] text-ink ${className}`}>
      <span aria-hidden className={`${mark} flex-none rounded-full bg-mint-deep`} />
      Meet in Asia
    </span>
  );
  if (!href) return inner;
  return (
    <Link href={href} aria-label="Meet in Asia home" className="inline-flex rounded-full py-1">
      {inner}
    </Link>
  );
}
