/**
 * Launch markets and the fixed option lists of the Weekly Board. The single source for cities, districts, time slots,
 * group sizes and chips: every page, picker and API reads these, and the database constraints in
 * supabase/migrations/20261218_0[2-4]_*.sql list exactly the same keys (scripts/test-board.mjs checks the two agree).
 *
 * Launch scope: Philippines (Cebu City, Manila) and Cambodia (Phnom Penh). English only.
 * No imports, so server code, client code and the plain-node tests can all load it.
 */

export const CITY_SLUGS = ['cebu-city', 'manila', 'phnom-penh'] as const;
export type CitySlug = (typeof CITY_SLUGS)[number];

export interface Market {
  slug: CitySlug;
  name: string;
  country: 'Philippines' | 'Cambodia';
  timeZone: 'Asia/Manila' | 'Asia/Phnom_Penh';
  /** Fixed UTC offset in hours (neither zone observes daylight saving). */
  utcOffsetHours: 8 | 7;
  districts: readonly string[];
  /** [latitude, longitude] of the city centre, for the Spot Map. */
  center: readonly [number, number];
  /** One line for the City Lounge card. */
  blurb: string;
  /** City card illustration (public/images/cities/). Camille never appears on the city cards. */
  image: string;
}

export const MARKETS: readonly Market[] = [
  {
    slug: 'cebu-city',
    name: 'Cebu City',
    country: 'Philippines',
    timeZone: 'Asia/Manila',
    utcOffsetHours: 8,
    districts: ['IT Park', 'Ayala/Lahug', 'Banilad', 'Other'],
    center: [10.3157, 123.8854],
    blurb: 'Coffee rows in IT Park, slow lunches around Ayala and Banilad.',
    image: '/images/cities/cebu.webp',
  },
  {
    slug: 'manila',
    name: 'Manila',
    country: 'Philippines',
    timeZone: 'Asia/Manila',
    utcOffsetHours: 8,
    districts: ['Makati', 'BGC', 'Pasay', 'Other'],
    center: [14.5547, 121.0244],
    blurb: 'Park benches in Makati, walkable blocks in BGC, sunsets in Pasay.',
    image: '/images/cities/manila.webp',
  },
  {
    slug: 'phnom-penh',
    name: 'Phnom Penh',
    country: 'Cambodia',
    timeZone: 'Asia/Phnom_Penh',
    utcOffsetHours: 7,
    districts: ['BKK1', 'Toul Tom Poung', 'Riverside', 'Other'],
    center: [11.5564, 104.9282],
    blurb: 'Cafe streets in BKK1, market lunches in Toul Tom Poung, river walks.',
    image: '/images/cities/phnom-penh.webp',
  },
];

export function isCitySlug(v: unknown): v is CitySlug {
  return typeof v === 'string' && (CITY_SLUGS as readonly string[]).includes(v);
}

export function getMarket(slug: string): Market | undefined {
  return MARKETS.find((m) => m.slug === slug);
}

export function cityName(slug: string): string {
  return getMarket(slug)?.name ?? slug;
}

export function isDistrictOf(city: string, district: unknown): boolean {
  const m = getMarket(city);
  return !!m && typeof district === 'string' && m.districts.includes(district);
}

export const TIME_SLOTS = [
  { key: 'morning', label: 'Morning', startHour: 8, endHour: 12 },
  { key: 'afternoon', label: 'Afternoon', startHour: 12, endHour: 17 },
  { key: 'evening', label: 'Evening', startHour: 17, endHour: 22 },
] as const;
export type TimeSlot = (typeof TIME_SLOTS)[number]['key'];

export const GROUP_SIZES = [
  { key: 'one_on_one', label: '1-on-1 coffee', seats: 2 },
  { key: 'small_3_4', label: 'Small group 3 to 4', seats: 4 },
  { key: 'small_5_6', label: 'Small group 5 to 6', seats: 6 },
] as const;
export type GroupSize = (typeof GROUP_SIZES)[number]['key'];

/**
 * The one chip set for Intro Cards ("looking for", max 2) and Open Tables ("intent tag", one).
 * Strictly non-dating: Meet in Asia is a city social board for public coffee meetups and small-group hangouts.
 */
export const CHIPS = [
  { key: 'coffee_hangouts', label: 'Coffee & hangouts' },
  { key: 'friends_locals', label: 'Friends & locals' },
  { key: 'new_in_town', label: 'New in town' },
  { key: 'activities_walks', label: 'Activities & walks' },
] as const;
export type ChipKey = (typeof CHIPS)[number]['key'];

export const LANGUAGES = ['English', 'Tagalog', 'Cebuano', 'Khmer', 'Other'] as const;
export type Language = (typeof LANGUAGES)[number];

export const OPENERS = [
  { key: 'coffee_this_week', label: 'Up for a coffee this week?' },
  { key: 'favorite_spots', label: 'Any favorite spots around here?' },
  { key: 'join_a_table', label: 'Want to open a table together?' },
] as const;
export type OpenerKey = (typeof OPENERS)[number]['key'];

export const SPOT_KINDS = ['cafe', 'park', 'restaurant'] as const;
export type SpotKind = (typeof SPOT_KINDS)[number];

/** How each kind of public spot is named and described across the board, the Spot Map and the table form. */
export const SPOT_KIND_INFO: Record<SpotKind, { label: string; detail: string }> = {
  cafe: { label: 'Cafe', detail: 'Coffee, tea and casual hangouts' },
  park: { label: 'Park', detail: 'Open-air walks and easy meeting points' },
  restaurant: { label: 'Restaurant', detail: 'Shared meals and food halls' },
};
export const spotKindLabel = (kind: string) => SPOT_KIND_INFO[kind as SpotKind]?.label ?? kind;

export const LIMITS = {
  displayName: 20,
  intro: 160,
  tableTitle: 50,
  tableNote: 140,
  sayHiNote: 140,
  passNote: 280,
  lookingForMax: 2,
  languagesMax: 3,
  bookingDays: 14,
} as const;

export const label = {
  chip: (k: string) => CHIPS.find((c) => c.key === k)?.label ?? k,
  slot: (k: string) => TIME_SLOTS.find((s) => s.key === k)?.label ?? k,
  group: (k: string) => GROUP_SIZES.find((g) => g.key === k)?.label ?? k,
  opener: (k: string) => OPENERS.find((o) => o.key === k)?.label ?? k,
};

export const isChip = (v: unknown): v is ChipKey => CHIPS.some((c) => c.key === v);
export const isLanguage = (v: unknown): v is Language => (LANGUAGES as readonly unknown[]).includes(v);
export const isTimeSlot = (v: unknown): v is TimeSlot => TIME_SLOTS.some((s) => s.key === v);
export const isGroupSize = (v: unknown): v is GroupSize => GROUP_SIZES.some((g) => g.key === v);
export const isOpener = (v: unknown): v is OpenerKey => OPENERS.some((o) => o.key === v);

/** Chip list validation shared by forms and APIs: known keys, no duplicates, 1..max. */
export function validChipList(values: unknown, max: number): values is ChipKey[] {
  return Array.isArray(values) && values.length >= 1 && values.length <= max && new Set(values).size === values.length && values.every(isChip);
}

export function validLanguages(values: unknown): values is Language[] {
  return (
    Array.isArray(values) &&
    values.length >= 1 &&
    values.length <= LIMITS.languagesMax &&
    new Set(values).size === values.length &&
    values.every(isLanguage)
  );
}

export const SITE_HOST = 'meetin.asia';
