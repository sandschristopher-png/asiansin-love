/**
 * The homepage city stage: one editorial photo of Camille (our host, never a member) per launch city, switched by the
 * oversized city names. No imports, so the plain-node tests can load it.
 */

export type HeroCityKey = 'manila' | 'cebu-city' | 'phnom-penh';

export interface HeroCity {
  key: HeroCityKey;
  /** The switcher label, set large. */
  label: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  /**
   * object-position for the object-cover frame. The vertical stays at 20% (the brief), the horizontal follows Camille so
   * her face stays in frame from a 390px portrait stage to a 1280px wide one.
   */
  focus: string;
  /** One line under the headline, specific to the city. */
  line: string;
}

/** Order on screen; the stage always opens on Manila. */
export const HERO_CITIES: readonly HeroCity[] = [
  {
    key: 'manila',
    label: 'Manila',
    src: '/images/camille/hero.webp',
    width: 2000,
    height: 1125,
    alt: 'Camille, our editorial host, with an iced coffee at a sidewalk cafe table',
    focus: '74% 20%',
    line: 'Iced coffee in Makati, walks around Ayala Triangle, Friday plans in BGC.',
  },
  {
    key: 'cebu-city',
    label: 'Cebu',
    src: '/images/camille/matcha.webp',
    width: 1400,
    height: 1400,
    alt: 'Camille, our editorial host, holding an iced matcha on a cafe terrace',
    focus: '50% 20%',
    line: 'Matcha in IT Park, slow lunches around Ayala and Banilad.',
  },
  {
    key: 'phnom-penh',
    label: 'Phnom Penh',
    src: '/images/hero/park-solo.webp',
    width: 1200,
    height: 1600,
    alt: 'Camille, our editorial host, sitting on the grass in a city park',
    focus: '50% 20%',
    line: 'Riverside walks, cafe streets in BKK1, market lunches in Toul Tom Poung.',
  },
];

export const DEFAULT_HERO_CITY: HeroCityKey = 'manila';

/** Photo choreography: the brief's ease-out curve and durations. */
export const HERO_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const HERO_ENTER_MS = 550;
export const HERO_EXIT_MS = 450;

/**
 * The sliding mint bar's spring (stiffness 380, damping 32, mass 1), sampled every ~16 ms over 600 ms into a CSS
 * linear() easing. It overshoots by about 1% and settles, like the spring, but runs on the compositor as a transform.
 */
export const SPRING_MS = 600;
export const SPRING_EASE =
  'linear(0, 0.0448, 0.1477, 0.2765, 0.4101, 0.5359, 0.647, 0.7405, 0.8162, 0.8754, 0.9202, 0.9529, 0.9758, 0.9913, 1.001, 1.0067, 1.0095, 1.0103, 1.01, 1.009, 1.0077, 1.0063, 1.005, 1.0038, 1.0028, 1.002, 1.0014, 1.0009, 1.0005, 1.0003, 1.0001, 1)';
