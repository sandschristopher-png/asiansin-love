import { T } from '@/components/i18n/T';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col items-start gap-4 px-5 py-20 sm:px-8 md:py-28">
      <p className="num text-[13px] font-medium text-accent-strong"><T>404 · Page not found</T></p>
      <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-0.025em] text-ink md:text-[40px]">
        <T>This page is not on the board</T>
      </h1>
      <p className="text-[15px] leading-[1.6] text-ink-soft">
        <T>That meetup may have already passed, or the link was mistyped. See open meetups across Metro Manila, Cebu, Phnom Penh, Bangkok, and Chiang Mai.</T>
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/meetups" className="btn-primary"><T>See open meetups</T></Link>
        <Link href="/cities" className="btn-secondary"><T>Browse cities</T></Link>
      </div>
    </div>
  );
}
