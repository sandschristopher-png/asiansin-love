/**
 * Preview data for local QA screenshots ONLY. Used when BOARD_PREVIEW_FIXTURES=1 AND Supabase is not configured (and never on
 * a Vercel production deployment, see lib/board/previewFlag.ts), so it
 * can never appear on a deployment that has a real database. Pages show a "Preview data" notice whenever it is active.
 * Places are well-known public spots typed as a host would; host names are invented placeholders.
 */
import type { BoardCounts, BoardTable } from '@/lib/board/types';
import { slotWindow, localDate, addDays } from '@/lib/board/expiry';
import type { CitySlug, TimeSlot } from '@/lib/markets';

export { previewFixturesOn } from '@/lib/board/previewFlag';

type Seed = [CitySlug, string, string, number, TimeSlot, BoardTable['group_size'], number, BoardTable['intent_tag'], string, number, string];

const SEEDS: Seed[] = [
  ['cebu-city', 'CB-4K', 'Evening walk around IT Park, then coffee', 0, 'evening', 'small_3_4', 2, 'activities_walks', 'Ana', 3, 'The Walk, Cebu IT Park'],
  ['cebu-city', 'CB-7M', 'New in Cebu, show me a good kape', 1, 'morning', 'small_3_4', 1, 'new_in_town', 'Jonas', 0, 'The Terraces, Ayala Center Cebu'],
  ['cebu-city', 'CB-2R', 'Saturday brunch, small group', 2, 'afternoon', 'small_5_6', 3, 'friends_locals', 'Mika', 5, 'Banilad Town Centre'],
  ['manila', 'MN-9P', 'Ayala Triangle walk then coffee', 0, 'evening', 'small_3_4', 1, 'activities_walks', 'Paolo', 2, 'Ayala Triangle Gardens, Makati'],
  ['manila', 'MN-3T', 'Board games at High Street', 3, 'evening', 'small_5_6', 4, 'friends_locals', 'Rina', 4, 'Bonifacio High Street, BGC'],
  ['phnom-penh', 'PP-5H', 'Khmer and English coffee swap', 1, 'morning', 'small_3_4', 1, 'coffee_hangouts', 'Sophea', 6, 'Street 278 cafe row, BKK1'],
  ['bangkok', 'BK-4T', 'Morning walk at Benjakitti Park', 1, 'morning', 'small_5_6', 3, 'activities_walks', 'Nok', 2, 'Benjakitti Park, MRT Queen Sirikit side'],
  ['chiang-mai', 'CM-6N', 'Coffee and coworking in Nimman', 1, 'morning', 'small_3_4', 2, 'coffee_hangouts', 'Ploy', 3, 'One Nimman, Nimmanhaemin Road'],
  ['phnom-penh', 'PP-8W', 'Sunset riverside walk', 2, 'evening', 'small_3_4', 1, 'new_in_town', 'Dara', 1, 'Sisowath Quay riverside'],
];

export function previewTables(city: CitySlug | null, now: Date): BoardTable[] {
  return SEEDS.filter(([c]) => !city || c === city).map(([c, code, title, dayOffset, slot, group, taken, tag, host, met, place]) => {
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
      place,
      host_first_name: host,
      host_met_irl: met,
    };
  });
}

export function previewCounts(city: CitySlug, now: Date): BoardCounts {
  const people: Record<CitySlug, number> = { 'cebu-city': 8, manila: 11, 'phnom-penh': 5, bangkok: 7, 'chiang-mai': 6 };
  return { tables_open: previewTables(city, now).length, people_around: people[city], tables_wrapped: 2 };
}
