/**
 * Does this connection fit what the member says? Used before posting a meetup, asking for a seat or joining a waitlist.
 * It reads the country of the connection only. The browser is never asked for a location. Lookups are cached per IP for a day.
 *
 *   Tor, open proxies, hosting servers     refused for everyone.
 *   Card says "Living here"                refused on a VPN, or from a country that is neither their card's city nor the
 *                                          meetup's city.
 *   Card says "Visiting"                   may plan from anywhere, VPN included: they do not claim to be there yet.
 *   No verdict (lookup down, local dev)    allowed.
 */
import type { NetworkTier } from '@/lib/safety/vpnCheck';

export const COUNTRY_CODE: Record<string, string> = { Philippines: 'PH', Cambodia: 'KH', Thailand: 'TH' };

export type LocationGate = { code: 'NETWORK_HIDDEN' | 'LOCATION_MISMATCH'; error: string } | null;

export function locationGate(a: {
  tier: NetworkTier;
  trusted: boolean;
  /** Two-letter country of the connection, or null when unknown. */
  country: string | null;
  status: 'living_here' | 'visiting';
  /** Countries that fit: the card's city and the meetup's city. */
  allowed: readonly string[];
}): LocationGate {
  if (a.trusted) return null;
  const resident = a.status === 'living_here';
  if (a.tier === 'high' || (a.tier === 'vpn' && resident)) {
    return { code: 'NETWORK_HIDDEN', error: 'Your connection hides where you are. Turn off any VPN, proxy or private relay, then try again.' };
  }
  if (resident && a.country && !a.allowed.includes(a.country)) {
    return { code: 'LOCATION_MISMATCH', error: 'Your card says you live here, but you seem to be in another country. If you are planning a trip, change your card to Visiting on My board.' };
  }
  return null;
}
