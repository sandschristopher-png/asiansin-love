import type { CitySlug, ChipKey, GroupSize, Language, SpotKind, TimeSlot } from '@/lib/markets';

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
  group_size: GroupSize;
  seats_total: number;
  seats_taken: number;
  intent_tag: ChipKey;
  status: 'open' | 'full';
  spot_id: string;
  spot_name: string;
  spot_kind: SpotKind;
  district: string;
  lat: number;
  lng: number;
  host_first_name: string;
  host_met_irl: number;
}

export interface Spot {
  id: string;
  slug: string;
  city: CitySlug;
  district: string;
  name: string;
  kind: SpotKind;
  lat: number;
  lng: number;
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
