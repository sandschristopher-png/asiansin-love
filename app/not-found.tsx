import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col items-start gap-4 px-4 py-20 md:px-6 md:py-28">
      <p className="num text-[13px] font-semibold text-accent-strong">404 | NO TABLE HERE</p>
      <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.02em]">This page is not on the board</h1>
      <p className="text-[15px] leading-relaxed text-ink-soft">
        It may have ended with last week&apos;s board, or the link was mistyped. This week&apos;s meetups are one tap away.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/meetups" className="btn-primary">See this week&apos;s board</Link>
        <Link href="/cities" className="btn-secondary">Browse cities</Link>
      </div>
    </div>
  );
}
