import Link from 'next/link';

/**
 * Wordmark (header and footer): lowercase "meet in asia." in Plus Jakarta Sans ExtraBold (800, a real weight, not faux
 * bold), -0.035em tracking, leading-none, no wrapping. #0D1B1E ink with only the final period in #355E54. No square
 * mark, badge, border, gradient or shadow. 21px / 24px from sm in the header, 21px / 22px in the footer. Screen readers
 * hear the brand as written everywhere else: "Meet in Asia".
 */
export function Wordmark({ href = '/', size = 'header', className = '' }: { href?: string | null; size?: 'header' | 'footer'; className?: string }) {
  const text = size === 'footer' ? 'text-[21px] sm:text-[22px]' : 'text-[21px] sm:text-[24px]';
  const inner = (
    <span className={`inline-flex items-center whitespace-nowrap font-sans ${text} font-extrabold leading-none tracking-[-0.035em] text-[#0D1B1E] ${className}`}>
      <span aria-hidden>
        meet in asia<span className="text-[#355E54]">.</span>
      </span>
      {!href && <span className="sr-only">Meet in Asia</span>}
    </span>
  );
  if (!href) return inner;
  return (
    <Link href={href} aria-label="Meet in Asia" className="inline-flex rounded-[8px] py-1">
      {inner}
    </Link>
  );
}
