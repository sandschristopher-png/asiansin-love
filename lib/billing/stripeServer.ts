/**
 * Server-only Stripe client for Local Pass. Null when STRIPE_SECRET_KEY is unset, so every Stripe route fails closed.
 * The API version is the one pinned by the installed SDK.
 */
import Stripe from 'stripe';
import { isNativeShellUserAgent, webCheckoutVisible } from '@/lib/billing/entitlements';

let client: Stripe | null = null;

export function stripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!client) client = new Stripe(key, { appInfo: { name: 'meetin.asia Local Pass' } });
  return client;
}

export function stripePrices(): { monthly?: string; annual?: string } {
  return {
    monthly: process.env.NEXT_PUBLIC_STRIPE_PRICE_MONTHLY || process.env.STRIPE_PRICE_MONTHLY || undefined,
    annual: process.env.NEXT_PUBLIC_STRIPE_PRICE_ANNUAL || process.env.STRIPE_PRICE_ANNUAL || undefined,
  };
}

/** Web checkout allowed for this request: Stripe switched on and not the Android app shell. */
export function checkoutAllowed(headers: Headers): boolean {
  return webCheckoutVisible({ NEXT_PUBLIC_STRIPE_ENABLED: process.env.NEXT_PUBLIC_STRIPE_ENABLED }, isNativeShellUserAgent(headers.get('user-agent')));
}
