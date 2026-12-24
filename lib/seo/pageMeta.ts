import type { Metadata } from 'next';
import { getMarket } from '@/lib/markets';

const SITE_URL = 'https://meetin.asia';

/** Static 1200 x 630 previews made by scripts/export-og.mjs. No counts, so a cached preview is never out of date. */
export function shareImage(citySlug?: string) {
  const m = citySlug ? getMarket(citySlug) : undefined;
  return m
    ? { url: `/og/${m.slug}.jpg`, width: 1200, height: 630, alt: m.imageAlt }
    : { url: '/og/home-3.jpg', width: 1200, height: 630, alt: 'A smiling woman with an iced latte at a small cafe table, an empty chair across from her' };
}

/** One page's title, description, canonical URL and matching share tags, so a shared link never shows the homepage's. */
export function pageMeta({ title, description, path, city, robots }: { title: string; description: string; path: string; city?: string; robots?: Metadata['robots'] }): Metadata {
  const url = `${SITE_URL}${path}`;
  const image = shareImage(city);
  const shareTitle = `${title} | Meet in Asia`;
  return {
    title,
    description,
    alternates: { canonical: url },
    ...(robots ? { robots } : {}),
    openGraph: { title: shareTitle, description, url, siteName: 'Meet in Asia', type: 'website', locale: 'en_US', images: [image] },
    twitter: { card: 'summary_large_image', title: shareTitle, description, images: [{ url: image.url, alt: image.alt }] },
  };
}
