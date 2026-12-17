import Link from 'next/link';

/** Flat wordmark lockup: a squared Dark Cyan mark and "Meet in Asia" with "in" as the accent highlight. */
export function Wordmark({ href = '/', size = 'md', className = '' }: { href?: string | null; size?: 'md' | 'lg'; className?: string }) {
  const box = size === 'lg' ? 'h-8 w-8 text-[15px]' : 'h-7 w-7 text-[13px]';
  const text = size === 'lg' ? 'text-[19px]' : 'text-[17px]';
  const inner = (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span aria-hidden className={`${box} inline-flex items-center justify-center rounded-[6px] bg-accent-strong font-bold text-white`}>
        M
      </span>
      <span className={`${text} font-bold tracking-[-0.02em] text-ink`}>
        Meet <span className="text-accent">in</span> Asia
      </span>
    </span>
  );
  if (!href) return inner;
  return (
    <Link href={href} aria-label="Meet in Asia home" className="inline-flex rounded-[6px]">
      {inner}
    </Link>
  );
}
