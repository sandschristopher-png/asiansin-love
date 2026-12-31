import type { NextConfig } from "next";

const SUPABASE_HOST = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  // A saved public page is never shown older than 30 minutes: after that the next visitor waits for a fresh one. Host
  // photo links inside it last an hour (lib/board/data.ts), so they cannot run out first.
  expireTime: 1800,
  experimental: {
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  // The Weekly Board rebuild archived the dating-era routes (legacy/). Every old public URL answers with a permanent 308 to
  // its closest new page, so bookmarks, the Android shell and search results land somewhere useful instead of a 404.
  async redirects() {
    const to = (source: string, destination: string) => ({ source, destination, permanent: true });
    const OTHER_CITIES = 'hanoi|ho-chi-minh-city|kuala-lumpur|phuket|seoul|siem-reap|singapore|taipei|tokyo';
    return [
      // friendsin.asia only forwards to the main site. Listed first so every path on it lands here.
      ...['friendsin.asia', 'www.friendsin.asia'].map((host) => ({
        source: '/:path*',
        has: [{ type: 'host' as const, value: host }],
        destination: 'https://meetin.asia/:path*?utm_source=friendsin_asia&utm_medium=redirect',
        permanent: true,
      })),
      // One address for the site. Previews on other vercel.app names are left alone, and so are
      // /api and /auth, so a webhook or a sign-in that is under way on an old address still arrives.
      ...['www.meetin.asia', 'asiansin-love.vercel.app'].map((host) => ({
        source: '/:path((?!api/|auth/).*)',
        has: [{ type: 'host' as const, value: host }],
        destination: 'https://meetin.asia/:path',
        statusCode: 301 as const,
      })),
      // Sign-in pages -> /join (the callback route stays at /auth/callback).
      to('/login', '/join'),
      to('/signup', '/join'),
      to('/forgot-password', '/join'),
      to('/reset-password', '/join'),
      to('/verify-email', '/join'),
      to('/auth/verify', '/join'),
      // Member screens -> My board.
      to('/onboarding/:path*', '/me'),
      to('/settings/:path*', '/me'),
      to('/profile/:path*', '/me'),
      to('/notifications/:path*', '/me'),
      to('/announcements/:path*', '/me'),
      to('/inbox/:path*', '/me'),
      to('/messages/:path*', '/me'),
      to('/chat/:path*', '/me'),
      to('/verify/:path*', '/me'),
      // Swipe, feeds and the old directory -> the board.
      to('/discover/:path*', '/cities'),
      to('/browse/:path*', '/cities'),
      to('/favorites/:path*', '/cities'),
      to('/sparks/:path*', '/cities'),
      to('/travel/:path*', '/cities'),
      to('/moments/:path*', '/meetups'),
      to('/upgrade/:path*', '/plus'),
      to('/features/:path*', '/'),
      to('/standards', '/safety'),
      // Tables were renamed to meetups, and the Spot Map was retired: old links land on the board.
      to('/tables', '/meetups'),
      to('/tables/:path*', '/meetups/:path*'),
      to('/map', '/meetups'),
      to('/map/:path*', '/meetups'),
      // Old city hubs and keyword pages -> the four launch boards, or the city list.
      to('/cebu', '/cities/cebu-city'),
      to('/cebu-city', '/cities/cebu-city'),
      to('/manila', '/cities/manila'),
      to('/metro-manila', '/cities/manila'),
      to('/cities/metro-manila', '/cities/manila'),
      to('/phnom-penh', '/cities/phnom-penh'),
      to('/bangkok', '/cities/bangkok'),
      to('/chiang-mai', '/cities/chiang-mai'),
      to(`/:city(${OTHER_CITIES})`, '/cities'),
      to('/cities/cebu', '/cities/cebu-city'),
      to(`/cities/:city(${OTHER_CITIES})`, '/cities'),
      to('/dating/cebu-dating', '/cities/cebu-city'),
      to('/dating/manila-dating', '/cities/manila'),
      to('/dating/phnom-penh-dating', '/cities/phnom-penh'),
      to('/dating/cambodia-dating', '/cities/phnom-penh'),
      to('/dating/khmer-dating', '/cities/phnom-penh'),
      to('/dating/:path*', '/cities'),
    ];
  },
  // Payment Request API for Stripe Checkout wallets (this origin only). No page asks for location.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Permissions-Policy', value: 'payment=(self), geolocation=()' },
          // No framing (clickjacking), no plugins, no <base> or form hijacking. Script sources are not limited here.
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
        ],
      },
      // Static fonts, SVGs and brand images in /public: cached for a year. These URLs carry no
      // content hash, so a changed asset must ship under a new file name to reach returning
      // visitors. (next/font and /_next/static files are already hashed and immutable.)
      {
        source: '/:all*(svg|woff|woff2|ttf|otf|png|jpg|jpeg|webp|avif|ico)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      // Editorial and city photos are updated in place, so keep a short browser cache with stale-while-revalidate.
      // Listed last: for the same header key, the last matching rule wins.
      {
        source: '/images/camille/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }],
      },
      {
        source: '/images/cities/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }],
      },
      // Share previews keep one stable URL per city, so a new design must be picked up within the hour.
      {
        source: '/og/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }],
      },
    ];
  },
  images: {
    // Next 16 only accepts listed qualities (default [75]); 80 is every site photo. 95 stays
    // listed so pages opened before the change keep loading theirs.
    qualities: [75, 80, 95],
    // Two-tier WebP delivery: ~640px for Discover cards, up to 1440px for the profile detail view
    // (matches the 1440px max edge from lib/utils/imageCompressor.ts). WebP only: fast to encode
    // and decoded in hardware on budget Android chipsets.
    formats: ['image/webp'],
    deviceSizes: [360, 414, 480, 640, 750, 828, 1080, 1200, 1440, 1920, 2048],
    imageSizes: [32, 48, 64, 96, 128, 160, 240, 320],
    remotePatterns: [
      // This project only: a wildcard would let anyone run their own files through our image optimizer.
      ...(SUPABASE_HOST ? [{ protocol: 'https' as const, hostname: SUPABASE_HOST }] : []),
    ],
  },
};

export default nextConfig;