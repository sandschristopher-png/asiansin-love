import type { MetadataRoute } from 'next';
import { CITY_SLUGS } from '@/lib/markets';

const SITE_URL = 'https://meetin.asia';

/** Public, crawlable pages of the Weekly Board only. Member pages and archived URLs are never listed. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const page = (path: string, changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly', priority: number) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });
  return [
    page('', 'daily', 1.0),
    page('/cities', 'daily', 0.9),
    ...CITY_SLUGS.map((slug) => page(`/cities/${slug}`, 'daily', 0.9)),
    page('/meetups', 'daily', 0.8),
    page('/faq', 'monthly', 0.6),
    page('/safety', 'monthly', 0.6),
    page('/plus', 'monthly', 0.5),
    page('/join', 'monthly', 0.5),
    page('/contact', 'yearly', 0.3),
    page('/terms', 'yearly', 0.3),
    page('/privacy', 'yearly', 0.3),
    page('/delete-account', 'yearly', 0.3),
  ];
}
