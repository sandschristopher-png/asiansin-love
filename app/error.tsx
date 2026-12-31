'use client';

import { T } from '@/components/i18n/T';
import Link from 'next/link';
import { useEffect } from 'react';
import { reportError } from '@/lib/client/errors';

export default function GlobalRouteError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error('[route-error]', error);
    reportError(error, 'page');
  }, [error]);

  return (
    <div className="mx-auto flex max-w-[640px] flex-col items-start gap-4 px-5 py-20 sm:px-8 md:py-28">
      <p className="num text-[13px] font-medium text-accent-strong"><T>Temporary hiccup</T></p>
      <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-0.025em] text-ink md:text-[40px]">
        <T>Could not load this page</T>
      </h1>
      <p className="text-[15px] leading-[1.6] text-ink-soft">
        <T>Your connection may have dropped for a moment. Try reloading, or head back to the open meetups across Metro Manila, Cebu,
        Phnom Penh, Bangkok, and Chiang Mai.</T>
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" onClick={() => retry()} className="btn-primary">
          <T>Try again</T>
        </button>
        <Link href="/meetups" className="btn-secondary">
          <T>See open meetups</T>
        </Link>
      </div>
    </div>
  );
}
