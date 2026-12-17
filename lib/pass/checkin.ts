/**
 * Check-in rules in plain functions, mirroring confirm_checkin() in 20261218_06_reputation.sql (unit tested in
 * scripts/test-pass.mjs). The server uses distance/location helpers before calling the database function; the database
 * is the authority for the window and the Met IRL credit.
 */

/** About 300 m from the venue counts as "at the venue". */
export const LOCATION_RADIUS_M = 300;
/** The same two members earn Met IRL together at most once per 7 days. */
export const PAIR_CREDIT_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Great-circle distance in metres. */
export function distanceMeters(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function isCoord(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
  );
}

/**
 * location_verified for a check-in. Coordinates are used for this one comparison and then dropped: only the boolean is
 * stored. Missing or denied location is a soft skip (false), never an error.
 */
export function locationVerified(
  device: { lat?: unknown; lng?: unknown } | null | undefined,
  venue: { lat: number; lng: number } | null | undefined
): boolean {
  if (!device || !venue || !isCoord(device.lat, device.lng)) return false;
  return distanceMeters(device.lat as number, device.lng as number, venue.lat, venue.lng) <= LOCATION_RADIUS_M;
}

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
