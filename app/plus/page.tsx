import { T } from '@/components/i18n/T';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMeta } from '@/lib/seo/pageMeta';
import { headers } from 'next/headers';
import { Check } from 'lucide-react';
import { currentUser, serviceDb } from '@/lib/server/clients';
import {
  FREE_FOREVER,
  LOCAL_PASS_NAME,
  LOCAL_PASS_PRICES,
  NEVER_SOLD,
  hasLocalPass,
  isNativeShellUserAgent,
  livePerks,
  webCheckoutVisible,
} from '@/lib/billing/entitlements';
import { WebOnly } from '@/components/billing/WebOnly';
import { ManageLocalPass } from '@/app/me/MeActions';
import { CheckoutButtons } from './CheckoutButtons';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = pageMeta({
  title: 'Local Pass',
  description:
    'Meet in Asia is free to use. Local Pass ($4 a month or $36 a year, the same price for everyone) adds up to 3 active meetups, posting in all five cities, weekly repeat, instant district alerts, and private invite links.',
  path: '/plus',
});

export default async function PlusPage() {
  const [user, h] = await Promise.all([currentUser(), headers()]);
  const native = isNativeShellUserAgent(h.get('user-agent'));
  const checkout = webCheckoutVisible({ NEXT_PUBLIC_STRIPE_ENABLED: process.env.NEXT_PUBLIC_STRIPE_ENABLED }, native);
  const db = user ? serviceDb() : null;
  const sub =
    user && db
      ? ((
          await db
            .from('subscriptions')
            .select('status, plan, current_period_end, cancel_at_period_end')
            .eq('user_id', user.id)
            .maybeSingle()
        ).data as { status: string; plan: string | null; current_period_end: string | null; cancel_at_period_end: boolean } | null)
      : null;

  const now = new Date();
  const activePass = hasLocalPass(sub, now);
  const pastDue = !activePass && sub?.status === 'past_due';

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-10 md:px-6 md:py-16">
      <header className="max-w-[680px] space-y-3">
        <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.02em] md:text-[44px]">{LOCAL_PASS_NAME}</h1>
        <p className="text-[16px] leading-relaxed text-ink-soft">
          <T>The board is free, and the parts that keep it honest always will be. Local Pass is for regular hosts who want more
          meetups, more cities, and extra hosting tools.</T>
        </p>
      </header>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-lg font-semibold"><T>Free, forever</T></h2>
          <ul className="mt-4 space-y-2.5">
            {FREE_FOREVER.map((f) => (
              <li key={f} className="flex gap-2 text-sm text-ink">
                <Check aria-hidden className="mt-0.5 h-4 w-4 flex-none text-accent" />
                <T>{f}</T>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="text-lg font-semibold"><T>Local Pass</T></h2>
          <p className="num mt-2 text-[22px] font-semibold text-ink">
            <span className="whitespace-nowrap"><T>{LOCAL_PASS_PRICES.monthly.label}</T></span>{' '}
            <span className="text-sm font-normal text-muted"><T>or</T></span>{' '}
            <span className="whitespace-nowrap"><T>{LOCAL_PASS_PRICES.annual.label}</T></span>
          </p>
          <h3 className="mt-5 text-[14px] font-semibold text-ink"><T>Included</T></h3>
          <ul className="mt-2 space-y-2.5">
            {livePerks().map((p) => (
              <li key={p.key} className="flex gap-2 text-sm">
                <Check aria-hidden className="mt-0.5 h-4 w-4 flex-none text-accent" />
                <span>
                  <span className="font-semibold text-ink"><T>{p.label}</T></span>
                  <span className="block text-ink-soft"><T>{p.detail}</T></span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            {native ? (
              <p className="surface p-3 text-sm text-ink-soft"><T>Local Pass is not sold in the app. Everything you need to meet people is free here.</T></p>
            ) : (
              <WebOnly fallback={<p className="surface p-3 text-sm text-ink-soft"><T>Local Pass is not sold in the app. Everything you need to meet people is free here.</T></p>}>
                {activePass ? (
                  <div className="surface space-y-3 p-4 text-sm">
                    <p className="font-semibold text-ink">
                      <T>Your Local Pass is active.</T>{' '}
                      {sub?.current_period_end && (
                        <span className="font-normal text-ink-soft">
                          <T vars={{ date: sub.current_period_end.slice(0, 10) }}>
                            {sub.cancel_at_period_end ? 'Ends on {date}.' : 'Renews on {date}.'}
                          </T>
                        </span>
                      )}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <ManageLocalPass />
                      <Link href="/me#local-pass" className="btn-secondary"><T>My board</T></Link>
                    </div>
                  </div>
                ) : pastDue ? (
                  <div className="surface space-y-3 p-4 text-sm">
                    <p className="text-ink">
                      <T>Your Local Pass payment is past due. Update your payment method to keep it active.</T>
                    </p>
                    <ManageLocalPass />
                  </div>
                ) : checkout ? (
                  <CheckoutButtons signedIn={Boolean(user)} />
                ) : (
                  <p className="surface p-3 text-sm text-ink-soft"><T>Local Pass opens soon. Every core feature is free in the meantime.</T></p>
                )}
              </WebOnly>
            )}
          </div>
        </section>
      </div>

      <section className="surface mt-5 p-6">
        <h2 className="text-lg font-semibold"><T>Never for sale</T></h2>
        <p className="mt-2 text-sm text-ink-soft"><T>Paying never changes how much people can trust you, or how much you can trust them.</T></p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {NEVER_SOLD.map((n) => (
            <li key={n} className="tag"><T>{n}</T></li>
          ))}
        </ul>
      </section>

      <section className="mt-10 grid gap-6 text-sm leading-relaxed text-ink-soft md:grid-cols-3">
        <div>
          <h3 className="font-semibold text-ink"><T>Cancel any time</T></h3>
          <p className="mt-1"><T>Cancel from My board in two taps. Your pass runs to the end of the period you paid for and does not renew.</T></p>
        </div>
        <div>
          <h3 className="font-semibold text-ink"><T>Refunds</T></h3>
          <p className="mt-1">
            <T slots={{ terms: { href: '/terms#cancellation', className: 'link' } }}>
              {'Payments are non-refundable except where the law requires, but accidental or duplicate charges reported promptly are reviewed. Details in our <terms>Terms</terms>.'}
            </T>
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-ink"><T>Secure payments</T></h3>
          <p className="mt-1"><T>Payments are handled by Stripe. We never see or store your card number.</T></p>
        </div>
      </section>
    </div>
  );
}
