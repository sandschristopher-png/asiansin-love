/**
 * The homepage's four launch cities, in order. The city tabs above the homepage board are the single source of truth
 * for the listings below. No imports, so the plain-node tests can load it.
 */

export type HeroCityKey = 'manila' | 'cebu-city' | 'phnom-penh' | 'bangkok';

export interface HeroCity {
  key: HeroCityKey;
  /** The pill label. */
  label: string;
}

/** Order on screen; the homepage always opens on Metro Manila. */
export const HERO_CITIES: readonly HeroCity[] = [
  { key: 'manila', label: 'Metro Manila' },
  { key: 'cebu-city', label: 'Cebu City' },
  { key: 'phnom-penh', label: 'Phnom Penh' },
  { key: 'bangkok', label: 'Bangkok' },
];

export const DEFAULT_HERO_CITY: HeroCityKey = 'manila';

