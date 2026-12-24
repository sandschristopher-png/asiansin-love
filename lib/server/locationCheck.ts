import { after } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getMarket } from '@/lib/markets';
import { COUNTRY_CODE, HOME_DAYS, locationVerdict, type LocationRefusal } from '@/lib/safety/locationGate';
import { assessNetwork, recordNetworkRisk } from '@/lib/safety/vpnCheck';

const DAY_MS = 86_400_000;
const codeOf = (city: string) => COUNTRY_CODE[getMarket(city)?.country ?? ''] ?? '';

/** Null when the member may go ahead. A member without a card is let through: the database asks for the card first. */
export async function checkLocation(db: SupabaseClient, headers: Headers, userId: string, meetup: { city: string } | { id: string }): Promise<LocationRefusal | null> {
  const [{ data: card }, city, net, { data: seen }, { data: trust }] = await Promise.all([
    db.from('intro_cards').select('city, status').eq('user_id', userId).maybeSingle(),
    'city' in meetup
      ? meetup.city
      : db.from('hangout_tables').select('city').eq('id', meetup.id).maybeSingle().then(({ data }) => (data?.city as string | undefined) ?? ''),
    assessNetwork(headers, { userId, db }),
    db.from('member_checks').select('geo_city, geo_verified_at').eq('user_id', userId).maybeSingle(),
    db.from('member_trust').select('met_irl_count').eq('user_id', userId).maybeSingle(),
  ]);
  if (!card || !city) return null;

  const home = codeOf(card.city as string);
  const seenAt = seen?.geo_verified_at ? Date.now() - Date.parse(seen.geo_verified_at as string) : Infinity;
  const seenHome = seenAt < HOME_DAYS * DAY_MS && codeOf((seen?.geo_city as string | null) ?? '') === home;
  const verdict = locationVerdict({
    tier: net.tier,
    trusted: net.trusted,
    country: net.ipCountry ?? net.headerCountry,
    status: card.status === 'visiting' ? 'visiting' : 'living_here',
    home,
    meetup: codeOf(city),
    known: seenHome || ((trust?.met_irl_count as number | undefined) ?? 0) > 0,
  });

  if (verdict.note) after(() => recordNetworkRisk(db, userId, net, { event: verdict.refuse ? 'location_refused' : 'location_noted', declaredCountry: home }));
  // Once a day is enough. Private: these columns never reach a browser.
  if (verdict.atHome && !(seenHome && seenAt < DAY_MS)) {
    const now = new Date().toISOString();
    after(async () => {
      const { error } = await db.from('member_checks').upsert({ user_id: userId, geo_city: card.city, geo_verified_at: now, updated_at: now }, { onConflict: 'user_id' });
      if (error) console.warn('[location] could not save the home check:', error.message);
    });
  }
  return verdict.refuse;
}
