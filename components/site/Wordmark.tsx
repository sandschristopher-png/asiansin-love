import Link from 'next/link';

/**
 * Wordmark: a tiny flat #326273 square, then "Meet in Asia" in title case, one solid colour, set in Space Grotesk so it
 * stands apart from the IBM Plex Sans body copy. No two-tone split, no border, no gradient, no shadow.
 */
export function Wordmark({ href = '/', size = 'md', className = '' }: { href?: string | null; size?: 'md' | 'lg'; className?: string }) {
  const text = size === 'lg' ? 'text-[22px]' : 'text-[19px]';
  const mark = size === 'lg' ? 'h-[11px] w-[11px]' : 'h-[10px] w-[10px]';
  const inner = (
    <span className={`inline-flex items-center gap-2 font-wordmark ${text} font-bold leading-none tracking-[-0.035em] text-accent-strong ${className}`}>
      <span aria-hidden className={`${mark} flex-none bg-accent-strong`} />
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
