import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col items-start gap-4 px-5 py-20 sm:px-8 md:py-28">
      <p className="num text-[13px] font-medium text-accent-strong">404 · Page not found</p>
      <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-0.025em] text-ink md:text-[40px]">
        This page is not on the board
      </h1>
      <p className="text-[15px] leading-[1.6] text-ink-soft">
        That plan may have already passed, or the link was mistyped. Open plans across Manila, Cebu City, and Phnom Penh
        are one tap away.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/meetups" className="btn-primary">See open plans</Link>
        <Link href="/cities" className="btn-secondary">Browse cities</Link>
      </div>
    </div>
  );
}
