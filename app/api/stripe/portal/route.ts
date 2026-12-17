import { NextResponse } from 'next/server';
import { fail, json, requireMember } from '@/lib/server/api';
import { stripeClient } from '@/lib/billing/stripeServer';
import { isNativeShellUserAgent } from '@/lib/billing/entitlements';

export const runtime = 'nodejs';

/** Opens the Stripe Customer Portal (update card, switch plan, cancel) for a member with a Stripe customer. */
export async function POST(req: Request) {
  if (isNativeShellUserAgent(req.headers.get('user-agent'))) return fail('Manage Local Pass on meetin.asia in a browser.', 404);
  const stripe = stripeClient();
  if (!stripe) return fail('Billing is not configured.', 503);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;

  const { data: sub } = await db.from('subscriptions').select('stripe_customer_id').eq('user_id', user.id).maybeSingle();
  if (!sub?.stripe_customer_id) return fail('No Local Pass billing on this account.', 404);
  try {
    const portal = await stripe.billingPortal.sessions.create({
      customer: sub.stripe_customer_id as string,
      return_url: `${new URL(req.url).origin}/me#local-pass`,
    });
    return json({ url: portal.url });
  } catch (err) {
    console.error('[stripe portal] failed:', err instanceof Error ? err.message : err);
    return fail('Could not open billing. Please try again.', 502);
  }
}
