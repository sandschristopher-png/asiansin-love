// Local Pass suite: entitlement checks, Stripe webhook signature verification (with the real Stripe SDK), subscription
// row mapping, and hiding web checkout inside the Android shell. Run: node scripts/test-billing.mjs
import Stripe from 'stripe';
import { loadLib } from './lib/load-ts.mjs';

const ent = await loadLib('billing/entitlements');
const ev = await loadLib('billing/stripeEvents');

let passed = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) passed++;
  else failures.push(`${name}${detail ? ` -> ${detail}` : ''}`);
}

const now = new Date('2026-12-18T00:00:00Z');

// --- Entitlements ------------------------------------------------------------------------------------------------------------------
check('no row: no pass', !ent.hasLocalPass(null, now));
check('active, period ahead: pass', ent.hasLocalPass({ status: 'active', current_period_end: '2027-01-18T00:00:00Z' }, now));
check('trialing: pass', ent.hasLocalPass({ status: 'trialing', current_period_end: null }, now));
check('active but period ended: no pass', !ent.hasLocalPass({ status: 'active', current_period_end: '2026-12-01T00:00:00Z' }, now));
for (const s of ['canceled', 'past_due', 'unpaid', 'incomplete', 'incomplete_expired', 'paused']) {
  check(`${s}: no pass`, !ent.hasLocalPass({ status: s, current_period_end: '2027-01-18T00:00:00Z' }, now));
}
{
  const free = ent.entitlementsFor(false);
  const paid = ent.entitlementsFor(true);
  check('free: 1 active table', free.maxActiveTables === 1 && !free.multiCityPosting);
  check('pass: 3 active tables, all cities', paid.maxActiveTables === 3 && paid.multiCityPosting);
  check('free host, first table', ent.canOpenTable(free, { homeCity: 'cebu-city', city: 'cebu-city', activeTables: 0 }).ok);
  check('free host, second table refused', ent.canOpenTable(free, { homeCity: 'cebu-city', city: 'cebu-city', activeTables: 1 }).reason === 'limit');
  check('free host, other city refused', ent.canOpenTable(free, { homeCity: 'cebu-city', city: 'manila', activeTables: 0 }).reason === 'city');
  check('pass host, third table ok', ent.canOpenTable(paid, { homeCity: 'cebu-city', city: 'manila', activeTables: 2 }).ok);
  check('pass host, fourth refused', ent.canOpenTable(paid, { homeCity: 'cebu-city', city: 'manila', activeTables: 3 }).reason === 'limit');
  const perkText = JSON.stringify(ent.LOCAL_PASS_PERKS) + ent.FREE_FOREVER.join(' ');
  check('Met IRL is never a perk', !/met irl/i.test(JSON.stringify(ent.LOCAL_PASS_PERKS)));
  check('Met IRL and check-ins stay free', /Met IRL/.test(ent.FREE_FOREVER.join(' ')) && /check-ins/.test(ent.FREE_FOREVER.join(' ')));
  check('no dating wording in Local Pass copy', !/dating|match|singles|spark/i.test(perkText));
  check('same price for everyone', ent.LOCAL_PASS_PRICES.monthly.amountUsd === 4 && ent.LOCAL_PASS_PRICES.annual.amountUsd === 36);
}
check('price map monthly', ent.planForPrice('price_m', { monthly: 'price_m', annual: 'price_y' }) === 'monthly');
check('price map annual', ent.planForPrice('price_y', { monthly: 'price_m', annual: 'price_y' }) === 'annual');
check('unknown price maps to nothing', ent.planForPrice('price_x', { monthly: 'price_m', annual: 'price_y' }) === null);
check('missing env prices map to nothing', ent.planForPrice('price_m', {}) === null);

// --- Checkout visibility ------------------------------------------------------------------------------------------------------------
check('hidden while Stripe is off', !ent.webCheckoutVisible({ NEXT_PUBLIC_STRIPE_ENABLED: 'false' }, false));
check('hidden by default', !ent.webCheckoutVisible({}, false));
check('shown on the web when on', ent.webCheckoutVisible({ NEXT_PUBLIC_STRIPE_ENABLED: 'true' }, false));
check('hidden in the Android shell even when on', !ent.webCheckoutVisible({ NEXT_PUBLIC_STRIPE_ENABLED: 'true' }, true));
check('Android WebView UA detected', ent.isNativeShellUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A; wv) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'));
check('app UA marker detected', ent.isNativeShellUserAgent('Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile MeetInAsiaApp/1.0'));
check('desktop Chrome is not the shell', !ent.isNativeShellUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'));
check('mobile Chrome is not the shell', !ent.isNativeShellUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'));

// --- Webhook signatures (real SDK) ----------------------------------------------------------------------------------------------------
{
  const stripe = new Stripe('sk_test_dummy_key_for_signature_tests');
  const secret = 'whsec_test_secret_for_unit_tests';
  const payload = JSON.stringify({ id: 'evt_test123', object: 'event', type: 'customer.subscription.updated', data: { object: {} } });
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret });

  const okRes = ev.verifyStripeEvent(stripe, payload, header, secret);
  check('valid signature accepted', okRes.ok && okRes.event.id === 'evt_test123', JSON.stringify(okRes));
  const tampered = ev.verifyStripeEvent(stripe, payload.replace('updated', 'deleted'), header, secret);
  check('tampered payload rejected with 400', !tampered.ok && tampered.status === 400);
  const wrongSecret = ev.verifyStripeEvent(stripe, payload, header, 'whsec_other');
  check('wrong secret rejected with 400', !wrongSecret.ok && wrongSecret.status === 400);
  const noHeader = ev.verifyStripeEvent(stripe, payload, null, secret);
  check('missing signature rejected with 400', !noHeader.ok && noHeader.status === 400);
  const garbage = ev.verifyStripeEvent(stripe, payload, 't=1,v1=deadbeef', secret);
  check('garbage signature rejected', !garbage.ok && garbage.status === 400);
  const noSecret = ev.verifyStripeEvent(stripe, payload, header, undefined);
  check('no webhook secret configured fails closed (500)', !noSecret.ok && noSecret.status === 500);
  const oldHeader = stripe.webhooks.generateTestHeaderString({ payload, secret, timestamp: Math.floor(Date.now() / 1000) - 3600 });
  const stale = ev.verifyStripeEvent(stripe, payload, oldHeader, secret);
  check('stale timestamp (replay) rejected', !stale.ok && stale.status === 400);
  check('not-JSON body rejected', !ev.verifyStripeEvent(stripe, 'not json', stripe.webhooks.generateTestHeaderString({ payload: 'not json', secret }), secret).ok);
}

// --- Subscription row mapping ----------------------------------------------------------------------------------------------------------
{
  const prices = { monthly: 'price_m', annual: 'price_y' };
  const sub = (status, priceId) => ({
    id: 'sub_123',
    customer: 'cus_456',
    status,
    cancel_at_period_end: false,
    items: { data: [{ price: { id: priceId }, current_period_end: 1797000000 }] },
  });
  const row = ev.subscriptionRow(sub('active', 'price_y'), prices);
  check('row maps plan and period', row.plan === 'annual' && row.status === 'active' && row.current_period_end === new Date(1797000000 * 1000).toISOString());
  check('row keeps customer and subscription ids', row.stripe_customer_id === 'cus_456' && row.stripe_subscription_id === 'sub_123');
  const unknown = ev.subscriptionRow(sub('active', 'price_other'), prices);
  check('unknown price never grants: stored as incomplete', unknown.status === 'incomplete' && unknown.plan === null);
  check('canceled stays canceled', ev.subscriptionRow(sub('canceled', 'price_m'), prices).status === 'canceled');
  check('member id from client_reference_id', ev.memberIdFrom({ client_reference_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' }) === 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  check('member id must be a uuid', ev.memberIdFrom({ client_reference_id: "x' or 1=1" }) === null);
  check('handled events', ev.HANDLED_EVENTS.has('customer.subscription.deleted') && !ev.HANDLED_EVENTS.has('invoice.created'));
}

console.log(`billing: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
