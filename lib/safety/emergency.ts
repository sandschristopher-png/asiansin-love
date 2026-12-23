/**
 * Emergency numbers by country, the one source for the Safety page and the city safety panel. Checked December 2026
 * against UK and Canadian government travel advice and Thai government pages. Recheck before changing any number.
 */
export type SafetyCountry = 'Philippines' | 'Cambodia' | 'Thailand';

export interface EmergencyLine {
  number: string;
  /** Short name on the button. */
  where: string;
  /** Who answers and when to call. */
  detail?: string;
  primary?: boolean;
}

export const EMERGENCY: Record<SafetyCountry, readonly EmergencyLine[]> = {
  Philippines: [{ number: '911', where: 'Philippines' }],
  Cambodia: [{ number: '117', where: 'Cambodia police' }],
  Thailand: [
    {
      number: '1155',
      where: 'Tourist Police',
      detail: 'Open 24/7 in English, Chinese, Japanese, Korean, Russian, French, German, and Hindi. Call for safety concerns, scams, theft, disputes, or help in English.',
      primary: true,
    },
    { number: '191', where: 'Police', detail: 'Royal Thai Police. Call for a crime in progress, violence, or an immediate threat. English may be limited.' },
    { number: '1669', where: 'Ambulance', detail: 'Medical emergencies. Call for a serious injury, accident, or illness. English may be limited.' },
  ],
};

/** Extra help for Thailand, shown under the three buttons. */
export const THAILAND_NOTES = {
  warning: 'In Thailand, dial 1155, 191, or 1669 instead of relying on 911.',
  other: 'Fire and rescue: 199. For travel questions that are not urgent, call the TAT helpline at 1672, 8 AM to 8 PM daily (may vary).',
  app: 'The free Thailand Tourist Police app can send your location and photos to the 1155 team.',
  landmark: 'Give the nearest BTS/MRT station, soi number, or mall landmark, and keep the venue name ready in Thai script.',
} as const;
