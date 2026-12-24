/**
 * Small helpers shared by the Weekly Board API routes: JSON responses, the signed-in caller, and member-facing messages
 * for the error codes the database functions raise.
 */
import { NextResponse } from 'next/server';
import { currentUser, serviceDb, type SessionUser } from '@/lib/server/clients';
import { ADULTS_ONLY, BIRTH_YEAR_INVALID } from '@/lib/birthYear';
import type { SupabaseClient } from '@supabase/supabase-js';

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export const fail = (error: string, status = 400, extra: Record<string, unknown> = {}) => json({ error, ...extra }, status);

const MESSAGES: Record<string, string> = {
  INTRO_CARD_REQUIRED: 'Post your intro card first.',
  TABLE_BAD_CITY: 'Pick Metro Manila, Cebu City, Phnom Penh, or Bangkok.',
  TABLE_BAD_PLACE: 'Name a public place or neighborhood, like IT Park or BKK1.',
  TABLE_PLACE_NOT_CONFIRMED: 'Confirm the place is public: no private homes or hotel rooms.',
  TABLE_BAD_DATE: 'Pick a day within the next two weeks.',
  TABLE_SLOT_PASSED: 'That time slot has already ended.',
  TABLE_BAD_SLOT: 'Pick morning, afternoon or evening.',
  TABLE_HOME_CITY_ONLY: 'Meetups go in your intro card city. Local Pass lets you post in all four cities.',
  ONE_ACTIVE_TABLE: 'You already host the maximum number of open meetups.',
  TABLE_NOT_OPEN: 'This meetup is no longer taking requests.',
  TABLE_FULL: 'This meetup is full.',
  BIRTH_YEAR_REQUIRED: 'Add your birth year to your intro card on My board first.',
  BIRTH_YEAR_INVALID,
  ADULTS_ONLY,
  HOST_AGE_MISSING: 'This meetup cannot take requests yet. The host still has to finish their intro card.',
  GUEST_AGE_MISSING: 'This guest still has to finish their intro card, so they cannot be approved yet.',
  AGE_GAP_TOO_WIDE: 'Hosts and guests need to be within 20 years of each other.',
  OWN_TABLE: 'You are hosting this meetup.',
  SEAT_COOLDOWN: 'Seat requests are paused for 7 days after two no-shows.',
  SEAT_ALREADY_REQUESTED: 'You already asked for a seat at this meetup.',
  SEAT_REQUEST_GONE: 'That request was already answered.',
  WAITLIST_NOT_OPEN: 'The waitlist is not open. Refresh the page: a seat may be free now.',
  WAITLIST_FULL: 'The waitlist is full.',
  SEAT_CHECKED_IN: 'You already checked in at this meetup.',
  SEAT_STARTED: 'This meetup has started, so the seat can no longer be given up.',
  TABLE_SAME_TIME: 'The meetup is already at that time. Pick another.',
  NO_SEAT_TO_LEAVE: 'You do not have a seat at this meetup.',
  NOT_HOST: 'Only the host can do that.',
  INTRO_SELF: 'That is your own card.',
  INTRO_RECIPIENT_UNAVAILABLE: 'This member is not available right now.',
  INTRO_DAILY_LIMIT: 'You can say hi to 3 people a day. Try again tomorrow.',
  INTRO_ALREADY_OPEN: 'You two already have an open intro.',
  INTRO_GONE: 'That intro was already answered.',
  PASS_NOT_FOUND: 'Pass not found.',
  PASS_LOCKED: 'The meetup is locked after the first check-in.',
  CHECKIN_SAME_MEMBER: 'Scan the other person\u2019s code, not your own.',
  CHECKIN_NOT_PARTICIPANT: 'That code is not from this meetup.',
  CHECKIN_OUTSIDE_WINDOW: 'Check-in opens during the meetup\u2019s time slot.',
  CHECKIN_TABLE_CLOSED: 'This meetup was closed.',
  NO_SHOW_NOT_ALLOWED: 'No-shows can only be marked for approved guests.',
  NO_SHOW_CHECKED_IN: 'This guest checked in.',
  NO_SHOW_OUTSIDE_WINDOW: 'No-shows can be marked in the 48 hours after the meetup ends.',
  NO_SHOW_ALREADY_MARKED: 'Already marked.',
  NOTE_DAILY_LIMIT: 'That is a lot of notes for one meetup. Try again tomorrow.',
  NOTE_TOO_FAST: 'Slow down a little.',
  REPORT_TARGET_NOT_FOUND: 'We could not find that.',
  REPORT_SELF: 'You cannot report yourself.',
};

/** Maps a Postgres error raised by our functions ("CODE") to a member-facing message. */
export function dbError(err: { message?: string } | null | undefined): { code: string; message: string } {
  const raw = err?.message ?? '';
  const code = Object.keys(MESSAGES).find((k) => raw.includes(k)) ?? 'UNKNOWN';
  return { code, message: MESSAGES[code] ?? 'Something went wrong. Please try again.' };
}

export type Authed = { user: SessionUser; db: SupabaseClient };

/** The signed-in caller plus the service client, or a ready error response. */
export async function requireMember(): Promise<Authed | NextResponse> {
  const user = await currentUser();
  if (!user) return fail('Please sign in.', 401);
  const db = serviceDb();
  if (!db) return fail('Service unavailable.', 503);
  return { user, db };
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

export const isUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
