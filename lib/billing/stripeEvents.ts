/**
 * Stripe webhook helpers for Local Pass. The route (app/api/stripe/webhook) passes the official Stripe client in, so this
 * module only imports types and stays testable in plain node (scripts/test-billing.mjs uses the real SDK).
 *
 * Fail closed: no secret, no signature, a bad signature or a stale timestamp all reject the request before anything is
 * read from the payload.
 */
import type Stripe from 'stripe';
import { planForPrice, type LocalPassPlan } from '@/lib/billing/entitlements';

export type VerifyResult = { ok: true; event: Stripe.Event } | { ok: false; status: 400 | 500; error: string };

export function verifyStripeEvent(
  stripe: Pick<Stripe, 'webhooks'>,
  rawBody: string,
  signature: string | null | undefined,
  secret: string | null | undefined
): VerifyResult {
  if (!secret) return { ok: false, status: 500, error: 'Webhook secret not configured' };
  if (!signature) return { ok: false, status: 400, error: 'Missing Stripe-Signature header' };
  try {
    const event = stripe.webhooks.constructEvent(rawBody, signature, secret);
    return { ok: true, event };
  } catch {
    return { ok: false, status: 400, error: 'Invalid signature' };
  }
}

/** Events that change a member's Local Pass. Everything else is acknowledged and ignored. */
export const HANDLED_EVENTS = new Set([
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'customer.subscription.paused',
  'customer.subscription.resumed',
]);

export interface SubscriptionUpsert {
  stripe_customer_id: string;
  stripe_subscription_id: string;
  status: string;
  plan: LocalPassPlan | null;
  price_id: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

const VALID_STATUS = new Set(['incomplete', 'incomplete_expired', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused']);

/** Builds the row for public.subscriptions from a Stripe subscription. Unknown prices are stored but never grant a plan. */
export function subscriptionRow(sub: Stripe.Subscription, prices: { monthly?: string; annual?: string }): SubscriptionUpsert {
  const item = sub.items?.data?.[0];
  const priceId = item?.price?.id ?? null;
  const periodEnd = (item as { current_period_end?: number } | undefined)?.current_period_end;
  const plan = planForPrice(priceId, prices);
  return {
    stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer.id,
    stripe_subscription_id: sub.id,
    // A subscription on a price we do not sell is stored as incomplete, so it can never unlock perks.
    status: plan && VALID_STATUS.has(sub.status) ? sub.status : 'incomplete',
    plan,
    price_id: priceId,
    current_period_end: typeof periodEnd === 'number' ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at_period_end: Boolean(sub.cancel_at_period_end),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The member id we attach at checkout (client_reference_id and metadata.user_id). */
export function memberIdFrom(obj: { client_reference_id?: string | null; metadata?: Record<string, string> | null } | null | undefined): string | null {
  const id = obj?.client_reference_id || obj?.metadata?.user_id || null;
  return id && UUID.test(id) ? id : null;
}
