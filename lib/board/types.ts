import type { CitySlug, ChipKey, StoredGroupSize, Language, TimeSlot } from '@/lib/markets';

/** One row of public_board() / public_table(): no member ids, photos or notes. */
export interface BoardTable {
  id: string;
  code: string;
  city: CitySlug;
  title: string;
  event_date: string;
  time_slot: TimeSlot;
  starts_at: string;
  ends_at: string;
  group_size: StoredGroupSize;
  seats_total: number;
  seats_taken: number;
  intent_tag: ChipKey;
  status: 'open' | 'full';
  /** Public place or neighborhood, free text written by the host (checked by lib/board/place.ts). */
  place: string;
  host_first_name: string;
  host_met_irl: number;
  /** Optional host flag: shown on the meetup card and page before anyone asks for a seat. */
  ladies_only?: boolean;
  /** Local Pass option: unlisted from public city boards, shared by direct invite link only. */
  is_private?: boolean;
  /**
   * The host's portrait, if one is ever exposed. public_board() does not return host photos today (privacy by design),
   * so cards fall back to a soft initial avatar. Never an editorial photo.
   */
  host_photo?: string | null;
}

export interface BoardCounts {
  tables_open: number;
  people_around: number;
  tables_wrapped: number;
}

export interface IntroCardRow {
  user_id: string;
  display_name: string;
  city: CitySlug;
  district: string;
  status: 'living_here' | 'visiting';
  visiting_month: string | null;
  looking_for: ChipKey[];
  languages: Language[];
  intro: string;
  photo_url: string | null;
  moderation_status: 'active' | 'hidden';
  active_until: string;
  created_at: string;
}

/** An Intro Card as shown in the member directory (photo already a short-lived signed URL). */
export interface MemberCard extends IntroCardRow {
  photo: string | null;
  met_irl: number;
}
