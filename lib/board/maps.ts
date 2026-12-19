import { getMarket } from '@/lib/markets';

export interface VenueMapUrls {
  query: string;
  googleSearch: string;
  googleDirections: string;
  appleSearch: string;
  appleDirections: string;
}

/**
 * Builds a clean map search query from free-text venue input plus the meetup's city and country, avoiding duplicate
 * city names when the host already typed them (e.g. "Denny's BGC" + manila -> "Denny's BGC, Manila, Philippines").
 */
export function venueMapQuery(place: string, citySlug?: string | null): string {
  const clean = place.trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  const market = citySlug ? getMarket(citySlug) : undefined;
  if (!market) return clean;
  const lower = clean.toLowerCase();
  const parts = [clean];
  const cityNeedles = market.slug === 'manila' ? ['metro manila', 'manila'] : [market.name.toLowerCase()];
  if (!cityNeedles.some((n) => lower.includes(n))) parts.push(market.name);
  if (!lower.includes(market.country.toLowerCase())) parts.push(market.country);
  return parts.join(', ');
}

/**
 * Dynamic map and GPS turn-by-turn routing links with zero venue database and zero map API keys.
 *   - Google Maps universal URLs open the Google Maps app on Android/iOS (if installed) or desktop browser.
 *   - Apple Maps universal URLs open native Apple Maps on iPhone, iPad, and Mac.
 */
export function venueMapUrls(place: string, citySlug?: string | null): VenueMapUrls {
  const query = venueMapQuery(place, citySlug);
  const encoded = encodeURIComponent(query);
  return {
    query,
    googleSearch: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
    googleDirections: `https://www.google.com/maps/dir/?api=1&destination=${encoded}`,
    appleSearch: `https://maps.apple.com/?q=${encoded}`,
    appleDirections: `https://maps.apple.com/?daddr=${encoded}`,
  };
}
