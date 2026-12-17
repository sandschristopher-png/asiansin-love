/**
 * Check-in rules in plain functions, mirroring confirm_checkin() in 20261218_06_reputation.sql (unit tested in
 * scripts/test-pass.mjs). Check-in is by the rotating code only: places are free text, so no location is asked for or
 * compared. The database is the authority for the window and the Met IRL credit.
 */

/** The same two members earn Met IRL together at most once per 7 days. */
export const PAIR_CREDIT_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export function insideWindow(startsAt: Date | null, endsAt: Date | null, now: Date): boolean {
  if (!startsAt || !endsAt) return false;
  return now.getTime() >= startsAt.getTime() && now.getTime() <= endsAt.getTime();
}

export interface PriorCredit {
  passId: string;
  creditedAt: Date;
}

/**
 * Anti-farming: credit Met IRL for this pair on this pass only if the pair has no credit on this pass yet and none in
 * the last 7 days on any pass.
 */
export function shouldCreditPair(passId: string, prior: readonly PriorCredit[], now: Date): boolean {
  if (prior.some((p) => p.passId === passId)) return false;
  return !prior.some((p) => p.creditedAt.getTime() > now.getTime() - PAIR_CREDIT_DAYS * DAY_MS);
}

/** Ordered pair key, as stored in met_pairs (user_a < user_b). */
export function pairKey(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}
