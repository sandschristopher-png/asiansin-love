/**
 * Preview data for the members-only screens (My board, Meetup Pass, Who is around) and the admin report queue, for local
 * QA screenshots ONLY. Every caller checks previewFixturesOn() first (BOARD_PREVIEW_FIXTURES=1, no Supabase configured,
 * not a Vercel production deployment), so none of this can render next to real data.
 *
 * The preview viewer is "Ana", the host of the sample meetup CB-4K in lib/board/previewFixtures.ts. All names are invented
 * placeholders; no photos are used.
 */
import type { SessionUser } from '@/lib/server/clients';
import type { IntroCardRow, MemberCard } from '@/lib/board/types';
import type { MyBoard } from '@/lib/board/me';
import type { PassContext } from '@/lib/pass/server';
import { previewTables } from '@/lib/board/previewFixtures';
import type { CitySlug } from '@/lib/markets';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const PREVIEW_ME = uid(1);
/** A live meetup pass (CB-4K, check-in open) and an intro pass with no plan yet. */
export const PREVIEW_TABLE_PASS = '7e57a55a-0000-4000-8000-000000000001';
export const PREVIEW_INTRO_PASS = '7e57a55a-0000-4000-8000-000000000002';

export const PREVIEW_VIEWER: SessionUser = { id: PREVIEW_ME, email: null };

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const iso = (ms: number) => new Date(ms).toISOString();

type Person = [id: string, name: string, city: CitySlug, district: string, status: IntroCardRow['status'], looking: IntroCardRow['looking_for'], langs: IntroCardRow['languages'], intro: string, met: number, daysLeft: number];

const PEOPLE: Person[] = [
  [PREVIEW_ME, 'Ana', 'cebu-city', 'IT Park', 'living_here', ['activities_walks', 'coffee_hangouts'], ['English', 'Cebuano'], 'Product designer, three years in Cebu. Happy to share the quiet cafes around IT Park and swap book picks.', 3, 4],
  [uid(2), 'Jonas', 'cebu-city', 'Ayala/Lahug', 'visiting', ['new_in_town'], ['English'], 'Here for two months on a remote contract. Looking for a morning walking route and a good kape.', 0, 6],
  [uid(3), 'Mika', 'cebu-city', 'Banilad', 'living_here', ['friends_locals', 'coffee_hangouts'], ['English', 'Tagalog', 'Cebuano'], 'Born here, back after years in Manila. I host a small Saturday brunch most weeks.', 5, 5],
  [uid(4), 'Leo', 'cebu-city', 'IT Park', 'living_here', ['activities_walks'], ['English', 'Tagalog'], 'Backend developer who likes to get outside after work. Looking for a regular crew for walks and weekend activities.', 1, 3],
  [uid(5), 'Sofia', 'cebu-city', 'Ayala/Lahug', 'visiting', ['new_in_town', 'friends_locals'], ['English', 'Other'], 'First time in the Philippines, staying through March. Keen on food markets and slow Sunday walks.', 0, 7],
  [uid(6), 'Ramon', 'cebu-city', 'Other', 'living_here', ['coffee_hangouts'], ['English', 'Cebuano'], 'Retired teacher near Fuente Osmena. Coffee, chess and local history, in that order.', 8, 2],
  [uid(7), 'Paolo', 'manila', 'Makati', 'living_here', ['activities_walks'], ['English', 'Tagalog'], 'Evening walker around Ayala Triangle. Usually ends at a coffee bar nearby.', 2, 5],
  [uid(8), 'Sophea', 'phnom-penh', 'BKK1', 'living_here', ['coffee_hangouts', 'friends_locals'], ['Khmer', 'English'], 'I run a Khmer and English coffee swap on Street 278. Beginners welcome.', 6, 6],
];

function card(p: Person, now: number): IntroCardRow {
  const [user_id, display_name, city, district, status, looking_for, languages, intro, , daysLeft] = p;
  return {
    user_id,
    display_name,
    city,
    district,
    status,
    visiting_month: status === 'visiting' ? new Date(now).toISOString().slice(0, 7) + '-01' : null,
    looking_for,
    languages,
    intro,
    photo_url: null,
    moderation_status: 'active',
    active_until: iso(now + daysLeft * DAY),
    created_at: iso(now - (7 - daysLeft) * DAY),
  };
}

const person = (id: string) => PEOPLE.find((p) => p[0] === id)!;
export const previewName = (id: string) => PEOPLE.find((p) => p[0] === id)?.[1] ?? 'Member';

export function previewMyCard(now: Date): IntroCardRow {
  return card(person(PREVIEW_ME), now.getTime());
}

export function previewTrust() {
  return { met_irl_count: 3, no_show_count: 0, cooldown_until: null };
}

export function previewMembers(city: CitySlug, now: Date): MemberCard[] {
  return PEOPLE.filter((p) => p[2] === city).map((p) => ({ ...card(p, now.getTime()), photo: null, met_irl: p[8] }));
}

/** The viewer hosts IT-4K (requests from Jonas and Mika), asked for a seat at BN-2R, and has one hello waiting. */
export function previewMyBoard(now: Date): MyBoard {
  const t = now.getTime();
  const tables = previewTables('cebu-city', now);
  const hosted = tables.find((x) => x.code === 'CB-4K')!;
  const asked = tables.find((x) => x.code === 'CB-2R')!;
  return {
    hosted: [
      {
        id: hosted.id,
        code: hosted.code,
        title: hosted.title,
        city: hosted.city,
        event_date: hosted.event_date,
        time_slot: hosted.time_slot,
        status: hosted.status,
        seats_total: hosted.seats_total,
        place: hosted.place,
        ends_at: hosted.ends_at,
        pass_id: PREVIEW_TABLE_PASS,
        requests: [
          { id: uid(901), requester_id: uid(2), name: 'Jonas', district: 'Ayala/Lahug', intro: person(uid(2))[7], met_irl: 0, status: 'approved' },
          { id: uid(902), requester_id: uid(3), name: 'Mika', district: 'Banilad', intro: person(uid(3))[7], met_irl: 5, status: 'approved' },
          { id: uid(903), requester_id: uid(5), name: 'Sofia', district: 'Ayala/Lahug', intro: person(uid(5))[7], met_irl: 0, status: 'pending' },
        ],
      },
      {
        id: 'preview-CB-1P',
        code: 'CB-1P',
        title: 'Weekend matinee, then a snack',
        city: 'cebu-city',
        event_date: iso(t - 2 * DAY).slice(0, 10),
        time_slot: 'afternoon',
        status: 'open',
        seats_total: 4,
        place: 'Ayala Center Cebu cinemas',
        ends_at: iso(t - 2 * DAY),
        pass_id: null,
        requests: [],
      },
    ],
    requests: [
      { table_id: asked.id, code: asked.code, title: asked.title, event_date: asked.event_date, time_slot: asked.time_slot, status: 'pending', pass_id: null },
    ],
    intros: [
      {
        id: uid(801),
        sender_id: uid(6),
        name: 'Ramon',
        district: 'Other',
        intro: person(uid(6))[7],
        opener: 'favorite_spots',
        note: 'I know a quiet place near the Circle with good tsokolate.',
        created_at: iso(t - 3 * 60 * MIN),
      },
    ],
    passes: [
      { id: PREVIEW_TABLE_PASS, kind: 'table', title: hosted.title, code: hosted.code, starts_at: iso(t - 20 * MIN), ends_at: iso(t + 70 * MIN), with_names: ['Jonas', 'Mika'] },
      { id: PREVIEW_INTRO_PASS, kind: 'intro', title: 'Coffee intro', code: null, starts_at: null, ends_at: null, with_names: ['Leo'] },
    ],
    notifications: [
      { id: uid(701), title: 'Sofia asked for a seat at IT-4K', description: 'Approve or decline from Meetups you host.', link_url: '/me#requests', is_read: false, created_at: iso(t - 25 * MIN) },
      { id: uid(702), title: 'Leo accepted your hello', description: 'Pick a public place and a time on your meetup pass.', link_url: `/pass/${PREVIEW_INTRO_PASS}`, is_read: true, created_at: iso(t - DAY) },
    ],
    subscription: null,
    districtAlerts: [],
  };
}

export interface PreviewPass {
  pass: PassContext;
  cards: { user_id: string; display_name: string; city: string }[];
  notes: { id: string; sender_id: string; body: string; created_at: string }[];
}

export function previewPass(id: string, now: Date): PreviewPass | null {
  const t = now.getTime();
  const cards = PEOPLE.map((p) => ({ user_id: p[0], display_name: p[1], city: p[2] }));
  if (id === PREVIEW_TABLE_PASS) {
    const table = previewTables('cebu-city', now).find((x) => x.code === 'CB-4K')!;
    return {
      pass: {
        id,
        kind: 'table',
        table_id: table.id,
        intro_id: null,
        city: table.city,
        place: table.place,
        starts_at: iso(t - 20 * MIN),
        ends_at: iso(t + 70 * MIN),
        participants: [
          { user_id: PREVIEW_ME, role: 'host', checked_in_at: null, no_show: false },
          { user_id: uid(2), role: 'guest', checked_in_at: null, no_show: false },
          { user_id: uid(3), role: 'guest', checked_in_at: iso(t - 5 * MIN), no_show: false },
        ],
        table: {
          id: table.id,
          code: table.code,
          title: table.title,
          status: 'open',
          host_id: PREVIEW_ME,
          time_slot: table.time_slot,
          event_date: table.event_date,
          group_size: table.group_size,
          intent_tag: table.intent_tag,
          note: 'Corner table by the window. Look for the green tote bag.',
        },
      },
      cards,
      notes: [
        { id: uid(601), sender_id: PREVIEW_ME, body: 'Grabbed the corner table by the window. Green tote bag on the chair.', created_at: iso(t - 18 * MIN) },
        { id: uid(602), sender_id: uid(3), body: 'Here too, ordering at the counter now.', created_at: iso(t - 6 * MIN) },
        { id: uid(603), sender_id: uid(2), body: 'Running ten minutes late, message me at [hidden] if you move.', created_at: iso(t - 2 * MIN) },
      ],
    };
  }
  if (id === PREVIEW_INTRO_PASS) {
    return {
      pass: {
        id,
        kind: 'intro',
        table_id: null,
        intro_id: uid(802),
        city: null,
        place: null,
        starts_at: null,
        ends_at: null,
        participants: [
          { user_id: PREVIEW_ME, role: 'member', checked_in_at: null, no_show: false },
          { user_id: uid(4), role: 'member', checked_in_at: null, no_show: false },
        ],
        table: null,
      },
      cards,
      notes: [],
    };
  }
  return null;
}
