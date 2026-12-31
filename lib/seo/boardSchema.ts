import type { BoardTable } from '@/lib/board/types';
import type { Market } from '@/lib/markets';

const SITE_URL = 'https://meetin.asia';

function safeJsonLd(doc: Record<string, unknown>): string {
  return JSON.stringify(doc).replace(/</g, '\\u003c');
}

/** Site-wide Organization + WebSite JSON-LD for Google Rich Results and brand entity indexing. */
export function siteJsonLd(): string {
  return safeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'Meet in Asia',
        url: SITE_URL,
        logo: `${SITE_URL}/icon-512.png`,
        areaServed: [
          { '@type': 'AdministrativeArea', name: 'Metro Manila', addressCountry: 'PH' },
          { '@type': 'City', name: 'Cebu City', addressCountry: 'PH' },
          { '@type': 'City', name: 'Phnom Penh', addressCountry: 'KH' },
          { '@type': 'City', name: 'Bangkok', addressCountry: 'TH' },
          { '@type': 'City', name: 'Chiang Mai', addressCountry: 'TH' },
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'Meet in Asia',
        url: SITE_URL,
        inLanguage: 'en',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
    ],
  });
}

/** City board CollectionPage + BreadcrumbList + Place + live Event JSON-LD for /cities/[slug]. */
export function cityBoardJsonLd(market: Market, tables: readonly BoardTable[]): string {
  const url = `${SITE_URL}/cities/${market.slug}`;
  const countryCode = { Philippines: 'PH', Cambodia: 'KH', Thailand: 'TH' }[market.country];

  const events = tables.slice(0, 12).map((t) => ({
    '@type': 'SocialEvent',
    name: t.title,
    startDate: t.starts_at,
    endDate: t.ends_at,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    isAccessibleForFree: true,
    url: `${SITE_URL}/meetups/${t.id}`,
    location: {
      '@type': 'Place',
      name: t.place,
      address: {
        '@type': 'PostalAddress',
        addressLocality: market.name,
        addressCountry: countryCode,
      },
    },
    organizer: {
      '@type': 'Organization',
      name: 'Meet in Asia',
      url: SITE_URL,
    },
  }));

  return safeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Meet in Asia', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Cities', item: `${SITE_URL}/cities` },
          { '@type': 'ListItem', position: 3, name: market.name, item: url },
        ],
      },
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name: `${market.name} meetups and small group hangouts | Meet in Asia`,
        description: `Free public meetups, coworking, movies, and small group hangouts across ${market.hubs.join(', ')} in ${market.name}.`,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: {
          '@type': 'Place',
          name: market.name,
          geo: {
            '@type': 'GeoCoordinates',
            latitude: market.center[0],
            longitude: market.center[1],
          },
          address: {
            '@type': 'PostalAddress',
            addressLocality: market.name,
            addressCountry: countryCode,
          },
          containsPlace: market.hubs.map((hub) => ({ '@type': 'Place', name: `${hub}, ${market.name}` })),
        },
        ...(events.length > 0 ? { mainEntity: { '@type': 'ItemList', itemListElement: events } } : {}),
      },
    ],
  });
}
