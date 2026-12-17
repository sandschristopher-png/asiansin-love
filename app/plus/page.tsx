import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { Check } from 'lucide-react';
import { currentUser } from '@/lib/server/clients';
import { FREE_FOREVER, LOCAL_PASS_NAME, LOCAL_PASS_PRICES, NEVER_SOLD, isNativeShellUserAgent, livePerks, plannedPerks, webCheckoutVisible } from '@/lib/billing/entitlements';
import { WebOnly } from '@/components/billing/WebOnly';
import { CheckoutButtons } from './CheckoutButtons';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Local Pass',
  description: 'Meet in Asia is free to use. Local Pass ($4 a month or $36 a year, the same price for everyone) adds more open meetups and posting in all three cities.',
  alternates: { canonical: 'https://meetin.asia/plus' },
};

export default async function PlusPage() {
  const [user, h] = await Promise.all([currentUser(), headers()]);
  const native = isNativeShellUserAgent(h.get('user-agent'));
  const checkout = webCheckoutVisible({ NEXT_PUBLIC_STRIPE_ENABLED: process.env.NEXT_PUBLIC_STRIPE_ENABLED }, native);

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-10 md:px-6 md:py-16">
      <header className="max-w-[680px] space-y-3">
        <p className="num text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-strong">Optional | same price for everyone</p>
        <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.02em] md:text-[44px]">{LOCAL_PASS_NAME}</h1>
        <p className="text-[16px] leading-relaxed text-ink-soft">
          The board is free, and the parts that keep it honest always will be. Local Pass is for regular hosts who want more
          meetups and more cities.
        </p>
      </header>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-lg font-semibold">Free, forever</h2>
          <ul className="mt-4 space-y-2.5">
            {FREE_FOREVER.map((f) => (
              <li key={f} className="flex gap-2 text-sm text-ink">
                <Check aria-hidden className="mt-0.5 h-4 w-4 flex-none text-accent" />
                {f}
              </li>
            ))}
          </ul>
        </section>
        <section className="card border-accent p-6">
          <h2 className="text-lg font-semibold">Local Pass</h2>
          <p className="num mt-2 text-[22px] font-semibold text-ink">
            <span className="whitespace-nowrap">{LOCAL_PASS_PRICES.monthly.label}</span> <span className="text-sm font-normal text-muted">or</span>{' '}
            <span className="whitespace-nowrap">{LOCAL_PASS_PRICES.annual.label}</span>
          </p>
          <h3 className="num mt-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">Included today</h3>
          <ul className="mt-2 space-y-2.5">
            {livePerks().map((p) => (
              <li key={p.key} className="flex gap-2 text-sm">
                <Check aria-hidden className="mt-0.5 h-4 w-4 flex-none text-accent" />
                <span>
                  <span className="font-semibold text-ink">{p.label}</span>
                  <span className="block text-ink-soft">{p.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <h3 className="num mt-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">Planned, not included yet</h3>
          <ul className="mt-2 space-y-1.5">
            {plannedPerks().map((p) => (
              <li key={p.key} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
                <span>{p.label}</span>
                <span className="tag">Coming soon</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-ink-soft">
            The price pays for the perks under Included today. Planned perks are listed so you can see where Local Pass is
            going; they are not part of what you buy until they ship, and we will say so on this page when they do.
          </p>
          <div className="mt-6">
            {native ? (
              <p className="surface p-3 text-sm text-ink-soft">Local Pass is not sold in the app. Everything you need to meet people is free here.</p>
            ) : (
              <WebOnly fallback={<p className="surface p-3 text-sm text-ink-soft">Local Pass is not sold in the app. Everything you need to meet people is free here.</p>}>
                {checkout ? (
                  <CheckoutButtons signedIn={Boolean(user)} />
                ) : (
                  <p className="surface p-3 text-sm text-ink-soft">Local Pass opens soon. Every core feature is free in the meantime.</p>
                )}
              </WebOnly>
            )}
          </div>
        </section>
      </div>

      <section className="surface mt-5 p-6">
        <h2 className="text-lg font-semibold">Never for sale</h2>
        <p className="mt-2 text-sm text-ink-soft">Paying never changes how much people can trust you, or how much you can trust them.</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {NEVER_SOLD.map((n) => (
            <li key={n} className="tag">{n}</li>
          ))}
        </ul>
      </section>

      <section className="mt-10 grid gap-6 text-sm leading-relaxed text-ink-soft md:grid-cols-3">
        <div>
          <h3 className="font-semibold text-ink">Cancel any time</h3>
          <p className="mt-1">Cancel from My board in two taps. Your pass runs to the end of the period you paid for and does not renew.</p>
        </div>
        <div>
          <h3 className="font-semibold text-ink">Refunds</h3>
          <p className="mt-1">
            Payments are non-refundable except where the law requires, but accidental or duplicate charges reported promptly are reviewed. Details in our <Link href="/terms#cancellation" className="link">Terms</Link>.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-ink">Secure payments</h3>
          <p className="mt-1">Payments are handled by Stripe. We never see or store your card number.</p>
        </div>
      </section>
    </div>
  );
}
