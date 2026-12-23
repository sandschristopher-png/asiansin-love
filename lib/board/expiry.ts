/**
 * The 7-day resetting board: when a table or an Intro Card is live, in plain functions (no imports beyond markets).
 * Mirrors the database (slot_bounds() in 20261218_04_tables.sql and the intro_cards guard in 20261218_03), so pages,
 * API checks and the unit tests (scripts/test-board.mjs) agree with what the database enforces.
 */
import { MARKETS, TIME_SLOTS, LIMITS, type CitySlug, type TimeSlot } from '@/lib/markets';

export const INTRO_LIVE_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

function offsetHours(city: string): number {
  const m = MARKETS.find((x) => x.slug === city);
  if (!m) throw new Error(`Unknown city: ${city}`);
  return m.utcOffsetHours;
}

/** "YYYY-MM-DD" of `now` in the city's local time. */
export function localDate(city: string, now: Date): string {
  const shifted = new Date(now.getTime() + offsetHours(city) * 3600 * 1000);
  return shifted.toISOString().slice(0, 10);
}

/** True for a day that exists: "2027-02-31" has the right shape but is not a date. */
export function isRealDate(date: unknown): date is string {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

/** Adds whole days to a "YYYY-MM-DD" date. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  return new Date(d.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/** UTC start and end of a time slot on a local date in the city. */
export function slotWindow(city: string, date: string, slot: TimeSlot): { startsAt: Date; endsAt: Date } {
  const s = TIME_SLOTS.find((t) => t.key === slot);
  if (!s) throw new Error(`Unknown slot: ${slot}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Bad date: ${date}`);
  const midnightUtc = Date.parse(`${date}T00:00:00Z`) - offsetHours(city) * 3600 * 1000;
  return {
    startsAt: new Date(midnightUtc + s.startHour * 3600 * 1000),
    endsAt: new Date(midnightUtc + s.endHour * 3600 * 1000),
  };
}

/** Booking rule: the local date is today or within the next 13 days (14 days in all) and the slot has not ended. */
export function isBookable(city: CitySlug, date: string, slot: TimeSlot, now: Date): boolean {
  const today = localDate(city, now);
  if (date < today || date > addDays(today, LIMITS.bookingDays - 1)) return false;
  return slotWindow(city, date, slot).endsAt.getTime() > now.getTime();
}

/** The next 14 local dates a table can be opened on (today first). */
export function bookableDates(city: CitySlug, now: Date): string[] {
  const today = localDate(city, now);
  return Array.from({ length: LIMITS.bookingDays }, (_, i) => addDays(today, i));
}

export interface TableLike {
  status: string;
  ends_at: string | Date;
  starts_at?: string | Date;
}

const ms = (v: string | Date) => (v instanceof Date ? v.getTime() : Date.parse(v));

/** A table is on the active board while it is open or full and its slot has not ended. */
export function isTableLive(t: TableLike, now: Date): boolean {
  return (t.status === 'open' || t.status === 'full') && ms(t.ends_at) > now.getTime();
}

export function liveTables<T extends TableLike>(tables: readonly T[], now: Date): T[] {
  return tables.filter((t) => isTableLive(t, now));
}

/** Ended in the last 7 days: the "wrapped this week" archive summary. */
export function recentlyWrapped<T extends TableLike>(tables: readonly T[], now: Date): T[] {
  return tables.filter(
    (t) => (t.status === 'open' || t.status === 'full') && ms(t.ends_at) <= now.getTime() && ms(t.ends_at) > now.getTime() - 7 * DAY_MS
  );
}

/** Today in the city and not yet ended: shows the live dot. */
export function isToday(t: TableLike & { starts_at: string | Date }, city: string, now: Date): boolean {
  return isTableLive(t, now) && localDate(city, new Date(ms(t.starts_at))) === localDate(city, now);
}

export interface IntroLike {
  moderation_status: string;
  active_until: string | Date;
}

/** An Intro Card shows on the board until active_until; after that only "Still around" brings it back. */
export function isIntroLive(c: IntroLike, now: Date): boolean {
  return c.moderation_status === 'active' && ms(c.active_until) > now.getTime();
}

export function liveIntros<T extends IntroLike>(cards: readonly T[], now: Date): T[] {
  return cards.filter((c) => isIntroLive(c, now));
}

/** What "Still around" sets: now + 7 days. */
export function stillAroundUntil(now: Date): Date {
  return new Date(now.getTime() + INTRO_LIVE_DAYS * DAY_MS);
}

/** Whole days left on a card (0 when hidden). */
export function daysLeft(c: IntroLike, now: Date): number {
  const left = ms(c.active_until) - now.getTime();
  return left <= 0 ? 0 : Math.ceil(left / DAY_MS);
}

/** True while the notice belongs on screen: a guest left, only two are going, nobody has met yet and it has not started. */
export function isDownToTwo(t: { status: string; starts_at?: string | null; ends_at: string | null; dropped_to_two_at?: string | null }, going: number, anyCheckedIn: boolean, now: Date): boolean {
  if (!t.dropped_to_two_at || going !== 2 || anyCheckedIn) return false;
  if (t.status !== 'open' && t.status !== 'full') return false;
  if (t.starts_at && Date.parse(t.starts_at) <= now.getTime()) return false;
  return !!t.ends_at && Date.parse(t.ends_at) > now.getTime();
}
