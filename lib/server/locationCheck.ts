import type { SupabaseClient } from '@supabase/supabase-js';
import { getMarket } from '@/lib/markets';
import { COUNTRY_CODE, locationGate, type LocationGate } from '@/lib/safety/locationGate';
import { assessNetwork } from '@/lib/safety/vpnCheck';

const codeOf = (city: string) => COUNTRY_CODE[getMarket(city)?.country ?? ''] ?? '';

/** Null when the member may go ahead. A member without a card is let through: the database asks for the card first. */
export async function checkLocation(db: SupabaseClient, headers: Headers, userId: string, meetup: { city: string } | { id: string }): Promise<LocationGate> {
  const [{ data: card }, city, net] = await Promise.all([
    db.from('intro_cards').select('city, status').eq('user_id', userId).maybeSingle(),
    'city' in meetup
      ? meetup.city
      : db.from('hangout_tables').select('city').eq('id', meetup.id).maybeSingle().then(({ data }) => (data?.city as string | undefined) ?? ''),
    assessNetwork(headers, { userId, db }),
  ]);
  if (!card || !city) return null;
  return locationGate({
    tier: net.tier,
    trusted: net.trusted,
    country: net.ipCountry ?? net.headerCountry,
    status: card.status === 'visiting' ? 'visiting' : 'living_here',
    allowed: [codeOf(card.city as string), codeOf(city)],
  });
}
