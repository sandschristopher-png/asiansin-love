import { NextResponse } from 'next/server';
import { fail, json, readJson, requireMember } from '@/lib/server/api';
import { checkoutAllowed, stripeClient, stripePrices } from '@/lib/billing/stripeServer';
import { hasLocalPass } from '@/lib/billing/entitlements';

export const runtime = 'nodejs';

/**
 * Starts a Stripe Checkout session for Local Pass. Nothing is granted here: the subscription row is written only by the
 * signed webhook. Refused when Stripe is off or the request comes from the Android app shell.
 */
export async function POST(req: Request) {
  if (!checkoutAllowed(req.headers)) return fail('Local Pass checkout is not available here.', 404);
  const stripe = stripeClient();
  if (!stripe) return fail('Checkout is not configured.', 503);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;

  const b = await readJson<{ plan?: unknown }>(req);
  const prices = stripePrices();
  const price = b?.plan === 'annual' ? prices.annual : b?.plan === 'monthly' ? prices.monthly : undefined;
  if (!price) return fail('Pick monthly or annual.');

  const { data: sub } = await db.from('subscriptions').select('stripe_customer_id, status, current_period_end').eq('user_id', user.id).maybeSingle();
  if (hasLocalPass(sub, new Date()) || sub?.status === 'past_due') {
    return fail('You already have Local Pass. Manage it from My board.', 409, { code: 'ALREADY_ACTIVE' });
  }

  const origin = new URL(req.url).origin;
  const existingCustomer = sub?.stripe_customer_id ? (sub.stripe_customer_id as string) : undefined;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price, quantity: 1 }],
      automatic_tax: { enabled: true },
      client_reference_id: user.id,
      metadata: { user_id: user.id },
      subscription_data: { metadata: { user_id: user.id } },
      ...(existingCustomer
        ? { customer: existingCustomer, customer_update: { address: 'auto' } }
        : user.email
          ? { customer_email: user.email }
          : {}),
      allow_promotion_codes: false,
      success_url: `${origin}/me?localpass=welcome#local-pass`,
      cancel_url: `${origin}/plus`,
    });
    if (!session.url) return fail('Checkout could not start.', 502);
    return json({ url: session.url });
  } catch (err) {
    console.error('[stripe checkout] failed:', err instanceof Error ? err.message : err);
    return fail('Checkout could not start. Please try again.', 502);
  }
}
