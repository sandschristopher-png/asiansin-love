/**
 * No-show rules, mirroring mark_no_show() in 20261218_06_reputation.sql (unit tested in scripts/test-board.mjs).
 *
 * The host may mark an approved guest who never checked in, only after the table's time window has ENDED (until then the
 * guest could still check in) and for up to 48 hours after. 2 no-shows within 30 days start a 7-day cooldown on seat
 * requests.
 */

export const NO_SHOW_MARK_HOURS = 48;
export const NO_SHOW_WINDOW_DAYS = 30;
export const NO_SHOW_THRESHOLD = 2;
export const COOLDOWN_DAYS = 7;

const HOUR_MS = 3600 * 1000;
const DAY_MS = 24 * HOUR_MS;

export type NoShowRefusal =
  | 'not_table_pass'
  | 'not_host'
  | 'not_guest'
  | 'not_approved'
  | 'checked_in'
  | 'too_early'
  | 'too_late'
  | 'already_marked';

export interface NoShowInput {
  passKind: 'table' | 'intro';
  callerIsHost: boolean;
  targetRole: 'host' | 'guest' | 'member' | null;
  targetApproved: boolean;
  targetCheckedIn: boolean;
  alreadyMarked: boolean;
  endsAt: Date;
  now: Date;
}

export function canMarkNoShow(i: NoShowInput): { ok: true } | { ok: false; reason: NoShowRefusal } {
  if (i.passKind !== 'table') return { ok: false, reason: 'not_table_pass' };
  if (!i.callerIsHost) return { ok: false, reason: 'not_host' };
  if (i.targetRole !== 'guest') return { ok: false, reason: 'not_guest' };
  if (!i.targetApproved) return { ok: false, reason: 'not_approved' };
  if (i.targetCheckedIn) return { ok: false, reason: 'checked_in' };
  if (i.now.getTime() < i.endsAt.getTime()) return { ok: false, reason: 'too_early' };
  if (i.now.getTime() > i.endsAt.getTime() + NO_SHOW_MARK_HOURS * HOUR_MS) return { ok: false, reason: 'too_late' };
  if (i.alreadyMarked) return { ok: false, reason: 'already_marked' };
  return { ok: true };
}

/** The cooldown end after recording a no-show at `now`, given all no-show dates (including the new one), or null. */
export function cooldownAfter(noShowDates: readonly Date[], now: Date, current: Date | null = null): Date | null {
  const recent = noShowDates.filter((d) => d.getTime() > now.getTime() - NO_SHOW_WINDOW_DAYS * DAY_MS).length;
  if (recent < NO_SHOW_THRESHOLD) return current;
  const next = new Date(now.getTime() + COOLDOWN_DAYS * DAY_MS);
  return current && current.getTime() > next.getTime() ? current : next;
}

export function inCooldown(cooldownUntil: Date | string | null | undefined, now: Date): boolean {
  if (!cooldownUntil) return false;
  const t = cooldownUntil instanceof Date ? cooldownUntil.getTime() : Date.parse(cooldownUntil);
  return Number.isFinite(t) && t > now.getTime();
}
