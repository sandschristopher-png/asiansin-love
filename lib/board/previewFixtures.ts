/**
 * Preview data for local QA screenshots ONLY. Used when BOARD_PREVIEW_FIXTURES=1 AND Supabase is not configured (and never on
 * a Vercel production deployment, see lib/board/previewFlag.ts), so it
 * can never appear on a deployment that has a real database. Pages show a "Preview data" notice whenever it is active.
 * Spot names mirror the seed in 20261218_02_spots.sql; host names are invented placeholders.
 */
import type { BoardCounts, BoardTable, Spot } from '@/lib/board/types';
import { slotWindow, localDate, addDays } from '@/lib/board/expiry';
import type { CitySlug, TimeSlot } from '@/lib/markets';

export { previewFixturesOn } from '@/lib/board/previewFlag';

export const SEED_SPOTS: Spot[] = [
  { id: 's01', slug: 'the-walk-it-park', city: 'cebu-city', district: 'IT Park', name: 'The Walk, Cebu IT Park', kind: 'restaurant', lat: 10.329, lng: 123.905 },
  { id: 's02', slug: 'central-bloc-it-park', city: 'cebu-city', district: 'IT Park', name: 'Central Bloc, Cebu IT Park', kind: 'restaurant', lat: 10.3302, lng: 123.9058 },
  { id: 's03', slug: 'ayala-center-terraces', city: 'cebu-city', district: 'Ayala/Lahug', name: 'The Terraces, Ayala Center Cebu', kind: 'restaurant', lat: 10.3181, lng: 123.905 },
  { id: 's04', slug: 'banilad-town-centre', city: 'cebu-city', district: 'Banilad', name: 'Banilad Town Centre', kind: 'restaurant', lat: 10.3428, lng: 123.9128 },
  { id: 's05', slug: 'fuente-osmena-circle', city: 'cebu-city', district: 'Other', name: 'Fuente Osmena Circle', kind: 'park', lat: 10.3115, lng: 123.8933 },
  { id: 's06', slug: 'ayala-triangle-gardens', city: 'manila', district: 'Makati', name: 'Ayala Triangle Gardens', kind: 'park', lat: 14.5571, lng: 121.0244 },
  { id: 's07', slug: 'salcedo-park', city: 'manila', district: 'Makati', name: 'Salcedo Park', kind: 'park', lat: 14.5603, lng: 121.0228 },
  { id: 's08', slug: 'burgos-circle', city: 'manila', district: 'BGC', name: 'Burgos Circle', kind: 'park', lat: 14.5514, lng: 121.0475 },
  { id: 's09', slug: 'bonifacio-high-street', city: 'manila', district: 'BGC', name: 'Bonifacio High Street', kind: 'restaurant', lat: 14.551, lng: 121.051 },
  { id: 's10', slug: 'moa-seaside-boulevard', city: 'manila', district: 'Pasay', name: 'Seaside Boulevard, Mall of Asia', kind: 'park', lat: 14.5352, lng: 120.98 },
  { id: 's11', slug: 'street-278-bkk1', city: 'phnom-penh', district: 'BKK1', name: 'Street 278 cafe row, BKK1', kind: 'cafe', lat: 11.5527, lng: 104.9238 },
  { id: 's12', slug: 'russian-market-ttp', city: 'phnom-penh', district: 'Toul Tom Poung', name: 'Russian Market food stalls', kind: 'restaurant', lat: 11.538, lng: 104.918 },
  { id: 's13', slug: 'sisowath-quay-riverside', city: 'phnom-penh', district: 'Riverside', name: 'Sisowath Quay riverside walk', kind: 'park', lat: 11.57, lng: 104.931 },
];

type Seed = [CitySlug, string, string, number, TimeSlot, BoardTable['group_size'], number, BoardTable['intent_tag'], string, number, string];

const SEEDS: Seed[] = [
  ['cebu-city', 'IT-4K', 'Evening walk around IT Park, then coffee', 0, 'evening', 'small_3_4', 2, 'activities_walks', 'Ana', 3, 's01'],
  ['cebu-city', 'AL-7M', 'New in Cebu, show me a good kape', 1, 'morning', 'one_on_one', 1, 'new_in_town', 'Jonas', 0, 's03'],
  ['cebu-city', 'BN-2R', 'Saturday brunch, small table', 2, 'afternoon', 'small_5_6', 3, 'friends_locals', 'Mika', 5, 's04'],
  ['manila', 'MK-9P', 'Ayala Triangle walk then coffee', 0, 'evening', 'small_3_4', 1, 'activities_walks', 'Paolo', 2, 's06'],
  ['manila', 'BG-3T', 'Board games at High Street', 3, 'evening', 'small_5_6', 4, 'friends_locals', 'Rina', 4, 's09'],
  ['phnom-penh', 'BK-5H', 'Khmer and English coffee swap', 1, 'morning', 'small_3_4', 1, 'coffee_hangouts', 'Sophea', 6, 's11'],
  ['phnom-penh', 'RS-8W', 'Sunset riverside walk', 2, 'evening', 'one_on_one', 1, 'new_in_town', 'Dara', 1, 's13'],
];

export function previewTables(city: CitySlug | null, now: Date): BoardTable[] {
  return SEEDS.filter(([c]) => !city || c === city).map(([c, code, title, dayOffset, slot, group, taken, tag, host, met, spotId]) => {
    // Each sample table sits at a spot in the district its code names (IT- in IT Park, AL- in Ayala/Lahug, ...).
    const spot = SEED_SPOTS.find((s) => s.id === spotId) ?? SEED_SPOTS.find((s) => s.city === c)!;
    let date = addDays(localDate(c, now), dayOffset);
    let w = slotWindow(c, date, slot);
    if (w.endsAt.getTime() <= now.getTime()) {
      date = addDays(date, 1);
      w = slotWindow(c, date, slot);
    }
    const seats = group === 'one_on_one' ? 2 : group === 'small_3_4' ? 4 : 6;
    return {
      id: `preview-${code}`,
      code,
      city: c,
      title,
      event_date: date,
      time_slot: slot,
      starts_at: w.startsAt.toISOString(),
      ends_at: w.endsAt.toISOString(),
      group_size: group,
      seats_total: seats,
      seats_taken: Math.min(seats, taken),
      intent_tag: tag,
      status: taken >= seats ? 'full' : 'open',
      spot_id: spot.id,
      spot_name: spot.name,
      spot_kind: spot.kind,
      district: spot.district,
      lat: spot.lat,
      lng: spot.lng,
      host_first_name: host,
      host_met_irl: met,
    };
  });
}

export function previewCounts(city: CitySlug, now: Date): BoardCounts {
  const people: Record<CitySlug, number> = { 'cebu-city': 8, manila: 11, 'phnom-penh': 5 };
  return { tables_open: previewTables(city, now).length, people_around: people[city], tables_wrapped: 2 };
}
