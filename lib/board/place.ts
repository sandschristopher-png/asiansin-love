/**
 * The "public place or neighborhood" a host types on a meetup card (and members set on an intro pass). There is no venue
 * list: the place is free text, so the server checks it here before anything reaches the database.
 *
 *   * 3 to 60 characters after trimming and collapsing spaces
 *   * no contact details, payment, off-platform or adult wording (the shared prepublish filter)
 *   * no private venues: homes, condos and apartments, hotel and motel rooms, Airbnbs, hostels, dorms, or a unit or room
 *     number. Plain names like "Coffee House" or "The Brew Room" pass; "my place", "hotel" or "Unit 12B" do not.
 *
 * The host also ticks a box confirming the place is public (PUBLIC_PLACE_CONFIRMATION). No imports beyond prepublish, so
 * it is unit tested in scripts/test-board.mjs.
 */
import { prepublish } from '@/lib/safety/prepublish';

export const PLACE_MIN = 3;
export const PLACE_MAX = 60;
export const PLACE_PLACEHOLDER = 'IT Park, Ayala Triangle, or BKK1';
export const PUBLIC_PLACE_CONFIRMATION =
  'This is a public place, like a cafe, park, mall or restaurant. Private homes, condos and hotel rooms are not allowed.';

const PRIVATE_PLACE: readonly RegExp[] = [
  /\b(my|your|his|her|our|their|ur)\s+(place|home|house|condo|unit|room|apartment|apt|flat|crib|pad|bed|villa)\b/i,
  /\b(at|from)\s+home\b/i,
  /\bhome\s+address\b/i,
  /\b(condo|condominium|apartment|apartelle|airbnb|air\s?bnb|hotel|motel|hostel|dorm|dormitory|guest\s?house|boarding\s+house|pension\s+house|lodging\s+house|townhouse|penthouse|bedspace|bedroom|staycation|transient|borey)s?\b/i,
  /\b(sogo|victoria\s+court|eurotel|red\s*doorz|\boyo\b|queensland\s+(?:motel|lodge|vrama|mactan))\b/i,
  /\b(private\s+(?:room|villa|pool|house|unit))\b/i,
  /\b(room|rm|unit|apt|suite|door|house|hse)\s*(?:no\.?|number|#)?\s*\d+[a-z]?\b/i,
  /\b(?:blk|block)\s*\d+\s*(?:,?\s*lot)\s*\d+\b/i,
  /#\s*\d+/,
];

export type PlaceCheck = { ok: true; place: string } | { ok: false; error: string };

/** Normalise and check a typed place. */
export function checkPlace(raw: unknown): PlaceCheck {
  const text = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '';
  if (text.length < PLACE_MIN) return { ok: false, error: 'Name a public place or neighborhood, like IT Park or BKK1.' };
  if (text.length > PLACE_MAX) return { ok: false, error: `Keep the place under ${PLACE_MAX} characters.` };
  const filtered = prepublish(text, 'public', { maxLength: PLACE_MAX });
  if (!filtered.ok) return { ok: false, error: `Place: ${filtered.reason}` };
  if (PRIVATE_PLACE.some((re) => re.test(text))) {
    return { ok: false, error: 'Meetups happen in public places only. Private homes, condos and hotel rooms are not allowed.' };
  }
  return { ok: true, place: filtered.text };
}
