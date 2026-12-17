import Link from 'next/link';

/**
 * Typographic wordmark: "Meet in Asia" as text only, one solid colour (#326273), set in Space Grotesk so it stands apart
 * from the Plus Jakarta Sans body copy. No icon mark, no two-tone split, no gradient, no shadow.
 */
export function Wordmark({ href = '/', size = 'md', className = '' }: { href?: string | null; size?: 'md' | 'lg'; className?: string }) {
  const text = size === 'lg' ? 'text-[22px]' : 'text-[19px]';
  const inner = (
    <span className={`font-wordmark ${text} font-bold leading-none tracking-[-0.035em] text-accent-strong ${className}`}>Meet in Asia</span>
  );
  if (!href) return inner;
  return (
    <Link href={href} aria-label="Meet in Asia home" className="inline-flex rounded-[6px] py-1">
      {inner}
    </Link>
  );
}
