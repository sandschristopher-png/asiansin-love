/**
 * Meet in Asia Local Pass: what is free, what the pass adds, and how an entitlement is read from the subscriptions row
 * (written only by the verified Stripe webhook). Pure functions, unit tested in scripts/test-billing.mjs.
 *
 * Local Pass is a convenience layer and the price is the same for everyone. It NEVER sells trust: Met IRL counts,
 * no-show records, check-ins and safety tools are identical for every member.
 */

export const LOCAL_PASS_NAME = 'Meet in Asia Local Pass';
export const LOCAL_PASS_PRICES = {
  monthly: { amountUsd: 4, label: '$4 / month' },
  annual: { amountUsd: 36, label: '$36 / year' },
} as const;
export type LocalPassPlan = keyof typeof LOCAL_PASS_PRICES;

/** Free for every member, forever. */
export const FREE_FOREVER = [
  'Browse every city board and meetup card',
  'Your intro card on your city board',
  '1 active meetup at a time',
  '"Say hi" intros (3 a day)',
  'Meetup pass check-ins and your Met IRL count',
  'Reporting, blocking and every safety tool',
] as const;

export type Perk =
  | 'extra_tables'
  | 'multi_city'
  | 'recurring_tables'
  | 'waitlist'
  | 'district_alerts'
  | 'private_invites'
  | 'share_styles';

export interface PerkInfo {
  key: Perk;
  label: string;
  detail: string;
  /**
   * true when the perk is enforced end to end in this release. false = planned and NOT part of what a member pays for:
   * /plus lists it under "Planned, not included", entitlementsFor() never grants it, and the Terms describe only live
   * perks. Flip to true only in the release that builds and enforces it.
   */
  live: boolean;
}

export const LOCAL_PASS_PERKS: readonly PerkInfo[] = [
  { key: 'extra_tables', label: 'Up to 3 active meetups', detail: 'Host more than one meetup at a time.', live: true },
  { key: 'multi_city', label: 'Post in all four cities', detail: 'Post meetups in Metro Manila, Cebu City, Phnom Penh, and Bangkok, wherever you are headed.', live: true },
  { key: 'recurring_tables', label: 'Weekly repeat', detail: 'Duplicate a meetup card to the same slot next week in one tap.', live: false },
  { key: 'waitlist', label: 'Waitlist on full meetups', detail: 'Get the next open seat when someone drops out.', live: false },
  { key: 'district_alerts', label: 'Instant district alerts', detail: 'A heads-up when a meetup is posted in your district.', live: false },
  { key: 'private_invites', label: 'Private meetup invite links', detail: 'Share a meetup card with people you already know.', live: false },
  { key: 'share_styles', label: 'Extra share-card styles', detail: 'More layouts for your weekly board card.', live: false },
];

/** Perks a member gets for the price today. */
export const livePerks = () => LOCAL_PASS_PERKS.filter((p) => p.live);
/** Planned perks, shown separately on /plus and never described as included. */
export const plannedPerks = () => LOCAL_PASS_PERKS.filter((p) => !p.live);

/** Never for sale. Listed on /plus so the line is explicit. */
export const NEVER_SOLD = ['Met IRL counts', 'Trust or verification badges', 'Placement on the board', 'Who can see you'] as const;

export interface SubscriptionRow {
  status: string;
  current_period_end: string | Date | null;
}

const ACTIVE = new Set(['active', 'trialing']);

/** Mirrors has_local_pass() in 20261218_09_subscriptions.sql. */
export function hasLocalPass(sub: SubscriptionRow | null | undefined, now: Date): boolean {
  if (!sub || !ACTIVE.has(sub.status)) return false;
  if (sub.current_period_end == null) return true;
  const end = sub.current_period_end instanceof Date ? sub.current_period_end.getTime() : Date.parse(sub.current_period_end);
  return Number.isFinite(end) && end > now.getTime();
}

export interface Entitlements {
  localPass: boolean;
  maxActiveTables: 1 | 3;
  multiCityPosting: boolean;
  perks: Record<Perk, boolean>;
}

export function entitlementsFor(localPass: boolean): Entitlements {
  // Unbuilt perks are never granted, even to paying members, so nothing can treat them as delivered.
  const perks = Object.fromEntries(LOCAL_PASS_PERKS.map((p) => [p.key, localPass && p.live])) as Record<Perk, boolean>;
  return { localPass, maxActiveTables: localPass ? 3 : 1, multiCityPosting: localPass, perks };
}

/** Whether a host may open another table in `city`, given their home city and how many live tables they host. */
export function canOpenTable(e: Entitlements, input: { homeCity: string; city: string; activeTables: number }): { ok: true } | { ok: false; reason: 'limit' | 'city' } {
  if (input.activeTables >= e.maxActiveTables) return { ok: false, reason: 'limit' };
  if (input.city !== input.homeCity && !e.multiCityPosting) return { ok: false, reason: 'city' };
  return { ok: true };
}

/** Stripe price id -> plan. Unknown prices map to null (never grant from an unknown price). */
export function planForPrice(priceId: string | null | undefined, prices: { monthly?: string; annual?: string }): LocalPassPlan | null {
  if (!priceId) return null;
  if (prices.monthly && priceId === prices.monthly) return 'monthly';
  if (prices.annual && priceId === prices.annual) return 'annual';
  return null;
}

/** Web checkout is shown only when Stripe is switched on AND the page is not inside the Android app shell. */
export function webCheckoutVisible(env: { NEXT_PUBLIC_STRIPE_ENABLED?: string }, inNativeShell: boolean): boolean {
  return env.NEXT_PUBLIC_STRIPE_ENABLED === 'true' && !inNativeShell;
}

/**
 * User agents of the Capacitor Android shell (see capacitor.config.ts appendUserAgent) and Android WebViews. The server
 * check; the browser adds a runtime check (lib/billing/nativeShell.ts) for app builds that predate the UA tag.
 */
export function isNativeShellUserAgent(ua: string | null | undefined): boolean {
  if (!ua) return false;
  return /MeetInAsiaApp/i.test(ua) || /; wv\)/.test(ua);
}
