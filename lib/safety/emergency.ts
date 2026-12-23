/**
 * Emergency numbers by country, the one source for the city pages, /safety, meetup pages and passes. Thailand was checked
 * in December 2026 against UK and Canadian government travel advice and Thai government pages. Recheck before changing any
 * number. The first line of each country is the one to try first.
 */
export type SafetyCountry = 'Philippines' | 'Cambodia' | 'Thailand';

export interface EmergencyLine {
  number: string;
  /** Who answers. */
  who: string;
  /** When to call. */
  detail: string;
}

export interface CountrySafety {
  lines: readonly EmergencyLine[];
  /** Shown first, beside the numbers. */
  warning?: string;
  /** Extra help, one short paragraph each. */
  notes: readonly string[];
}

export const EMERGENCY: Record<SafetyCountry, CountrySafety> = {
  Philippines: {
    lines: [{ number: '911', who: 'Emergency services', detail: 'Call for a crime in progress, an immediate threat, a fire, or a medical emergency.' }],
    notes: ['Give the nearest landmark, street, or mall, and the venue name.'],
  },
  Cambodia: {
    lines: [{ number: '117', who: 'Police', detail: 'Call for a crime in progress, violence, or an immediate threat.' }],
    notes: ['Give the nearest landmark, street number, or market, and the venue name.'],
  },
  Thailand: {
    lines: [
      {
        number: '1155',
        who: 'Tourist Police',
        detail: 'Open 24/7 in English, Chinese, Japanese, Korean, Russian, French, German, and Hindi. Call for safety concerns, scams, theft, disputes, or help in English.',
      },
      { number: '191', who: 'Police', detail: 'Royal Thai Police. Call for a crime in progress, violence, or an immediate threat. English may be limited.' },
      { number: '1669', who: 'Ambulance', detail: 'Medical emergencies. Call for a serious injury, accident, or illness. English may be limited.' },
    ],
    warning: 'In Thailand, dial 1155, 191, or 1669 instead of relying on 911.',
    notes: [
      'Fire and rescue: 199. For travel questions that are not urgent, call the TAT helpline at 1672, 8 AM to 8 PM daily (may vary).',
      'The free Thailand Tourist Police app can send your location and photos to the 1155 team.',
      'Give the nearest BTS/MRT station, soi number, or mall landmark, and keep the venue name ready in Thai script.',
    ],
  },
};
