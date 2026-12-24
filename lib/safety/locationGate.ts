/**
 * Does this connection fit what the member says? Used before posting a meetup, asking for a seat or joining a waitlist.
 * It reads the country of the connection only. The browser is never asked for a location. Lookups are cached per IP for a day.
 *
 *   Tor, open proxies, hosting servers     refused for everyone.
 *   VPN or private relay                   allowed, and noted for staff when the card says "Living here".
 *   "Living here", in another country      allowed (and noted) if the member was seen at home in the last six months, has met
 *                                          someone through a meetup, or the meetup is in that country. Otherwise refused.
 *   Card says "Visiting"                   may plan from anywhere: they do not claim to be there yet.
 *   No verdict (lookup down, local dev)    allowed.
 */
import type { NetworkTier } from '@/lib/safety/vpnCheck';

export const COUNTRY_CODE: Record<string, string> = { Philippines: 'PH', Cambodia: 'KH', Thailand: 'TH' };

/** How long being seen at home covers a trip. */
export const HOME_DAYS = 180;

export type LocationRefusal = { code: 'NETWORK_HIDDEN' | 'LOCATION_MISMATCH'; error: string };
export type LocationVerdict = {
  /** Shown to the member. Null when they may go ahead. */
  refuse: LocationRefusal | null;
  /** Worth a line in the Admin Console. */
  note: boolean;
  /** An ordinary connection in the card's own country: remember it, so a later trip is not a surprise. */
  atHome: boolean;
};

const OK: LocationVerdict = { refuse: null, note: false, atHome: false };

export function locationVerdict(a: {
  tier: NetworkTier;
  trusted: boolean;
  /** Two-letter country of the connection, or null when unknown. */
  country: string | null;
  status: 'living_here' | 'visiting';
  /** Country of the card's city, and of the meetup's city. */
  home: string;
  meetup: string;
  /** Seen at home lately, or has met someone through a meetup. */
  known: boolean;
}): LocationVerdict {
  if (a.trusted) return OK;
  if (a.tier === 'high') {
    return { ...OK, refuse: { code: 'NETWORK_HIDDEN', error: 'Your connection goes through a proxy or a server, so we cannot accept it. Switch to normal Wi-Fi or mobile data, then try again.' } };
  }
  if (a.status !== 'living_here') return OK;
  if (a.tier === 'vpn') return { ...OK, note: true };
  if (!a.country) return OK;
  if (a.country === a.home) return { ...OK, atHome: a.tier === 'clean' };
  if (a.country === a.meetup) return OK;
  if (a.known) return { ...OK, note: true };
  return {
    ...OK,
    note: true,
    refuse: { code: 'LOCATION_MISMATCH', error: 'Your card says you live here, but you seem to be in another country. If you are away for now, change your card to Visiting on My board.' },
  };
}
