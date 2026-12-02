/**
 * The Plus checkout switch. It is NOT wired to any button yet: the website has no checkout, and Plus is bought only in
 * the Android app through Google Play Billing (lib/billing/nativePlay.ts). Kept so a future web checkout has one
 * on/off value to read. Only the exact value "true" counts. It is a NEXT_PUBLIC_ variable, read at build time.
 */
export function plusCheckoutEnabled(value: string | undefined): boolean {
  return value === 'true';
}

export const PLUS_CHECKOUT_ENABLED = plusCheckoutEnabled(process.env.NEXT_PUBLIC_PLUS_CHECKOUT_ENABLED);
