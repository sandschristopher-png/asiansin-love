/**
 * The homepage's three launch cities, in order, and the spring the sliding highlights use. The city pills under the hero
 * are the single source of truth for the board below. No imports, so the plain-node tests can load it.
 */

export type HeroCityKey = 'manila' | 'cebu-city' | 'phnom-penh';

export interface HeroCity {
  key: HeroCityKey;
  /** The pill label. */
  label: string;
}

/** Order on screen; the homepage always opens on Manila. */
export const HERO_CITIES: readonly HeroCity[] = [
  { key: 'manila', label: 'Manila' },
  { key: 'cebu-city', label: 'Cebu' },
  { key: 'phnom-penh', label: 'Phnom Penh' },
];

export const DEFAULT_HERO_CITY: HeroCityKey = 'manila';

/**
 * The sliding highlight's spring (stiffness 380, damping 32, mass 1), sampled every ~16 ms over 600 ms into a CSS
 * linear() easing. It overshoots by about 1% and settles, like the spring, but runs as a plain CSS transition.
 */
export const SPRING_MS = 600;
export const SPRING_EASE =
  'linear(0, 0.0448, 0.1477, 0.2765, 0.4101, 0.5359, 0.647, 0.7405, 0.8162, 0.8754, 0.9202, 0.9529, 0.9758, 0.9913, 1.001, 1.0067, 1.0095, 1.0103, 1.01, 1.009, 1.0077, 1.0063, 1.005, 1.0038, 1.0028, 1.002, 1.0014, 1.0009, 1.0005, 1.0003, 1.0001, 1)';
