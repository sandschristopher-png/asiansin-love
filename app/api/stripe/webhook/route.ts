import type Stripe from 'stripe';
import { serviceDb } from '@/lib/server/clients';
import { stripeClient, stripePrices } from '@/lib/billing/stripeServer';
import { HANDLED_EVENTS, memberIdFrom, subscriptionRow, verifyStripeEvent } from '@/lib/billing/stripeEvents';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const reply = (body: unknown, status = 200) => Response.json(body, { status });

/**
 * The only writer of public.subscriptions. The raw body is verified against STRIPE_WEBHOOK_SECRET before anything is
 * read; the subscription is then re-fetched from Stripe so out-of-order deliveries always store the latest state.
 * Processed event ids are recorded, so a replayed event changes nothing.
 */
export async function POST(req: Request) {
  const stripe = stripeClient();
  if (!stripe) return reply({ error: 'Stripe not configured' }, 500);
  const raw = await req.text();
  const verified = verifyStripeEvent(stripe, raw, req.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET);
  if (!verified.ok) return reply({ error: verified.error }, verified.status);
  const event = verified.event;

  if (!HANDLED_EVENTS.has(event.type)) return reply({ received: true, ignored: true });

  const db = serviceDb();
  if (!db) return reply({ error: 'Database not configured' }, 500);

  const { data: seen } = await db.from('stripe_webhook_events').select('id').eq('id', event.id).maybeSingle();
  if (seen) return reply({ received: true, duplicate: true });

  let subscriptionId: string | null = null;
  let memberId: string | null = null;
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.mode !== 'subscription') return reply({ received: true, ignored: true });
    subscriptionId = typeof session.subscription === 'string' ? session.subscription : (session.subscription?.id ?? null);
    memberId = memberIdFrom(session);
  } else {
    const sub = event.data.object as Stripe.Subscription;
    subscriptionId = sub.id;
    memberId = memberIdFrom({ metadata: sub.metadata });
  }
  if (!subscriptionId) return reply({ received: true, ignored: true });

  let sub: Stripe.Subscription;
  try {
    sub = await stripe.subscriptions.retrieve(subscriptionId);
  } catch (err) {
    console.error('[stripe webhook] retrieve failed:', err instanceof Error ? err.message : err);
    return reply({ error: 'Retry later' }, 500);
  }
  const row = subscriptionRow(sub, stripePrices());
  memberId = memberId ?? memberIdFrom({ metadata: sub.metadata });
  if (!memberId) {
    const { data: byCustomer } = await db.from('subscriptions').select('user_id').eq('stripe_customer_id', row.stripe_customer_id).maybeSingle();
    memberId = (byCustomer?.user_id as string | undefined) ?? null;
  }
  if (!memberId) {
    console.warn('[stripe webhook] no member for subscription', sub.id);
    return reply({ received: true, unmatched: true });
  }

  const { error } = await db.from('subscriptions').upsert({ user_id: memberId, ...row, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) {
    console.error('[stripe webhook] upsert failed:', error.message);
    return reply({ error: 'Retry later' }, 500);
  }
  await db.from('stripe_webhook_events').upsert({ id: event.id, type: event.type }, { onConflict: 'id', ignoreDuplicates: true });
  return reply({ received: true });
}
