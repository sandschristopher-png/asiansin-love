/**
 * Launch markets and the fixed option lists of the Weekly Board. The single source for cities, districts, time slots,
 * group sizes and chips: every page, picker and API reads these, and the database constraints in
 * supabase/migrations/20261218_0[2-4]_*.sql list the same keys, plus the retired one_on_one (scripts/test-board.mjs checks the two agree).
 *
 * Launch scope: Philippines (Metro Manila, Cebu City), Cambodia (Phnom Penh) and Thailand (Bangkok, Chiang Mai). The copy here is
 * English; translations are looked up by it (lib/i18n/site.ts).
 * No imports, so server code, client code and the plain-node tests can all load it.
 */

export const CITY_SLUGS = ['manila', 'cebu-city', 'phnom-penh', 'bangkok', 'chiang-mai'] as const;
export type CitySlug = (typeof CITY_SLUGS)[number];

export interface Market {
  slug: CitySlug;
  name: string;
  country: 'Philippines' | 'Cambodia' | 'Thailand';
  timeZone: 'Asia/Manila' | 'Asia/Phnom_Penh' | 'Asia/Bangkok';
  /** Fixed UTC offset in hours (neither zone observes daylight saving). */
  utcOffsetHours: 8 | 7;
  districts: readonly string[];
  /** Neighborhood hubs as they read in copy (display only; `districts` holds the stored values). */
  hubs: readonly string[];
  /** Easy plan ideas for the city's empty-board snapshot (display only). */
  ideas: string;
  /** [latitude, longitude] of the city centre. */
  center: readonly [number, number];
  /** One line for the City Lounge card. */
  blurb: string;
  /** City card photo slot (public/cities/<slug>.webp). Camille never appears on the city cards. */
  image: string;
  /** Pixel size of the photo, so it renders uncropped at its natural ratio. null shows a clean neutral placeholder instead.
   *  To change a photo, replace the file in public/cities/ and update its size, alt text and credit here. */
  imageSize: readonly [number, number] | null;
  /** Attribution for a freely licensed city photo (Wikimedia Commons), shown on the card and linked on /cities. */
  imageCredit: { author: string; license: string; licenseUrl: string; source: string } | null;
  /** Alt text for the city photo. */
  imageAlt: string;
  /** Share description, when the city has its own. */
  shareDescription?: string;
  /** Rail stops and lasting public landmarks by district. Cafes come and go, so none are named. */
  areas?: readonly { district: string; stations: string; landmarks: string }[];
  /** Placeholder and one planning tip on the post form. */
  placeExample?: string;
  outdoorTip?: string;
}

/** In display order everywhere: Metro Manila, Cebu City, Phnom Penh, Bangkok, Chiang Mai. */
export const MARKETS: readonly Market[] = [
  {
    slug: 'manila',
    name: 'Metro Manila',
    country: 'Philippines',
    timeZone: 'Asia/Manila',
    utcOffsetHours: 8,
    districts: ['Makati', 'BGC', 'Pasay', 'Other'],
    hubs: ['Makati', 'BGC', 'Pasay'],
    ideas: 'Movies, park walks, lunch, and coworking',
    center: [14.5547, 121.0244],
    blurb: 'Weekend markets in Makati, morning coffee in BGC, and sunsets in Pasay.',
    image: '/cities/manila.webp',
    imageSize: [1200, 900],
    imageAlt: 'Bonifacio Global City and Makati skylines at sunset in Metro Manila',
    imageCredit: {
      author: 'Mickeyeva',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      source: 'https://commons.wikimedia.org/wiki/File:View_from_Grand_Hyatt_Manila_overlooking_Bonifacio_Global_City_and_Makati_skylines_at_sunset.jpg',
    },
  },
  {
    slug: 'cebu-city',
    name: 'Cebu',
    country: 'Philippines',
    timeZone: 'Asia/Manila',
    utcOffsetHours: 8,
    districts: ['IT Park', 'Ayala/Lahug', 'Banilad', 'Other'],
    hubs: ['IT Park', 'Ayala', 'Banilad'],
    ideas: 'Lunch, coworking, weekend movies, and casual walks',
    center: [10.3157, 123.8854],
    blurb: 'Coworking sessions in IT Park, movie nights around Ayala, and dinners in Banilad.',
    image: '/cities/cebu.webp',
    imageSize: [1200, 900],
    imageAlt: 'Cebu City skyline overlooking the city towers and harbor under a clear blue sky',
    imageCredit: {
      author: 'Danielrkeith',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      source: 'https://commons.wikimedia.org/wiki/File:CebuCity_from_Hotel.jpg',
    },
  },
  {
    slug: 'phnom-penh',
    name: 'Phnom Penh',
    country: 'Cambodia',
    timeZone: 'Asia/Phnom_Penh',
    utcOffsetHours: 7,
    districts: ['BKK1', 'Toul Tom Poung', 'Riverside', 'Other'],
    hubs: ['BKK1', 'Tuol Tom Poung', 'Riverside'],
    ideas: 'Market lunches, coworking, movies, and evening walks',
    center: [11.5564, 104.9282],
    blurb: 'Long brunches in BKK1, noodle lunches in Tuol Tom Poung, and hangouts by the river.',
    image: '/cities/phnom-penh.webp',
    imageSize: [1200, 900],
    imageAlt: 'Phnom Penh skyline rising behind the Royal Palace, National Museum, and Mekong riverfront',
    imageCredit: {
      author: 'Mao Piseth',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      source: 'https://commons.wikimedia.org/wiki/File:Skyline_of_Phnom_Penh.jpg',
    },
    shareDescription:
      'Free public meetups in Phnom Penh: coffee, walks, and lunch around BKK1, Tuol Tom Poung, and Riverside. Small groups, open to everyone 18+.',
  },
  {
    slug: 'bangkok',
    name: 'Bangkok',
    country: 'Thailand',
    timeZone: 'Asia/Bangkok',
    utcOffsetHours: 7,
    districts: ['Asok / Phrom Phong', 'Ari', 'Silom / Sathorn', 'Other'],
    hubs: ['Asok', 'Ari', 'Silom'],
    ideas: 'Park walks, coffee, lunch, and coworking',
    center: [13.7367, 100.5605],
    blurb: 'Evening strolls near Asok, neighborhood cafes in Ari, and street food in Silom.',
    image: '/cities/bangkok.webp',
    imageSize: [1200, 900],
    imageAlt: 'Raised skywalk over the wetlands of Benjakitti Forest Park with the Bangkok skyline behind',
    imageCredit: {
      author: 'Supanut Arunoprayote',
      license: 'CC BY 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      source: 'https://commons.wikimedia.org/wiki/File:Benjakitti_Forest_Park_(I).jpg',
    },
    shareDescription:
      'Meet locals, newcomers, and travelers in Bangkok for coffee, lunch, walks, and coworking in public places. Small groups.',
    areas: [
      { district: 'Asok / Phrom Phong', stations: 'BTS Asok, MRT Sukhumvit, BTS Phrom Phong', landmarks: 'Benjakitti Park and Terminal 21' },
      { district: 'Ari', stations: 'BTS Ari', landmarks: 'the cafe streets off Phahonyothin Road' },
      { district: 'Silom / Sathorn', stations: 'BTS Sala Daeng, MRT Si Lom, BTS Chong Nonsi, MRT Lumphini', landmarks: 'Lumphini Park' },
    ],
    placeExample: 'Benjakitti Park, or a cafe near BTS Ari',
    outdoorTip:
      'Planning a walk at Benjakitti or Lumphini? Add a nearby backup cafe or station exit to your note, for heavy rain or high PM2.5 days (especially January to April).',
  },
  {
    slug: 'chiang-mai',
    name: 'Chiang Mai',
    country: 'Thailand',
    timeZone: 'Asia/Bangkok',
    utcOffsetHours: 7,
    districts: ['Nimman', 'Old City', 'Santitham', 'Other'],
    hubs: ['Nimman', 'Old City', 'Santitham'],
    ideas: 'Cafe mornings, coworking, night markets, and mountain walks',
    center: [18.7883, 98.9853],
    blurb: 'Coffee mornings in Nimman, temple walks in the Old City, and dinners in Santitham.',
    image: '/cities/chiang-mai.webp',
    imageSize: [1200, 900],
    imageAlt: 'Golden chedi and traditional Lanna roof of Wat Phra That Doi Suthep under a blue sky in Chiang Mai',
    imageCredit: {
      author: 'Philip Nalangan',
      license: 'CC BY 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      source: 'https://commons.wikimedia.org/wiki/File:Doi_Suthep_Temple_Chiang_Mai_Thailand.jpg',
    },
    shareDescription:
      'Meet locals, newcomers, and travelers in Chiang Mai for coffee, lunch, walks, and coworking in public places. Small groups.',
    areas: [
      { district: 'Nimman', stations: 'Nimmanhaemin Road and Maya intersection', landmarks: 'One Nimman and the cafe lanes off Soi 1 to Soi 17' },
      { district: 'Old City', stations: 'Tha Phae Gate and Chang Phueak Gate', landmarks: 'Tha Phae Gate square and Buak Hard Public Park' },
      { district: 'Santitham', stations: 'Huay Kaew Road and Santitham Circle', landmarks: 'the quiet local cafes and noodle spots around Santitham' },
    ],
    placeExample: 'One Nimman, or a cafe near Tha Phae Gate',
    outdoorTip:
      'Planning an outdoor walk? Add a nearby cafe backup to your note during burning season (February to April) or heavy rain.',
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

/** Sizes a host can pick, host included. The first one is the default. */
export const GROUP_SIZES = [
  { key: 'small_5_6', label: 'Up to 6', seats: 6 },
  { key: 'small_3_4', label: 'Up to 4', seats: 4 },
] as const;
export type GroupSize = (typeof GROUP_SIZES)[number]['key'];
/** What a stored meetup can hold: 'one_on_one' is retired for new posts, but older rows keep it. */
export type StoredGroupSize = GroupSize | 'one_on_one';

/**
 * The one chip set for Intro Cards ("looking for", max 2) and Open Tables ("intent tag", one).
 * Strictly non-dating: Meet in Asia is a city social board for public meetups and small-group hangouts.
 */
export const CHIPS = [
  { key: 'coffee_hangouts', label: 'Hangouts' },
  { key: 'friends_locals', label: 'Group events' },
  { key: 'new_in_town', label: 'New in town' },
  { key: 'activities_walks', label: 'Activities' },
] as const;
export type ChipKey = (typeof CHIPS)[number]['key'];

export const LANGUAGES = ['English', 'Tagalog', 'Cebuano', 'Khmer', 'Thai', 'Other'] as const;
export type Language = (typeof LANGUAGES)[number];

export const OPENERS = [
  { key: 'coffee_this_week', label: 'Free to hang out this week?' },
  { key: 'favorite_spots', label: 'Any favorite places around here?' },
  { key: 'join_a_table', label: 'Want to post a meetup together?' },
] as const;
export type OpenerKey = (typeof OPENERS)[number]['key'];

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
  group: (k: string) => (k === 'one_on_one' ? '2 people' : GROUP_SIZES.find((g) => g.key === k)?.label ?? k),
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
