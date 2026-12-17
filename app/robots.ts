import type { MetadataRoute } from 'next';

const SITE_URL = 'https://meetin.asia';

/**
 * Public board pages are open to crawlers; member-only pages, APIs and auth routes are not. Archived earlier URLs
 * 308-redirect (next.config.ts), so they are not listed here at all.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // No /admin entry: listing it would reveal the stealth-404 admin console.
      disallow: ['/api/', '/auth/', '/me', '/members/', '/pass/', '/meetups/new'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
