import type { Metadata, Viewport } from 'next';
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google';
import PwaRegister from '@/components/PwaRegister';
import { NativeAuthBridge } from '@/components/NativeAuthBridge';
import { NativeBackButton } from '@/components/NativeBackButton';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { RouteEnter } from '@/components/site/RouteEnter';
import { currentUser } from '@/lib/server/clients';
import './globals.css';

// Plus Jakarta Sans for body copy, headings and UI (dates, times and counts use tabular-nums). Space Grotesk for the
// "Meet in Asia" wordmark and the oversized hero city switcher. Fraunces italic for the one warm accent word ("coffee" in the hero). JetBrains
// Mono strictly for short codes such as CB-4K.
const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-sans-face',
});
const accent = Fraunces({
  subsets: ['latin'],
  weight: 'variable',
  style: ['italic'],
  display: 'swap',
  variable: '--font-accent-face',
});
const wordmark = Space_Grotesk({
  subsets: ['latin'],
  weight: ['700'],
  display: 'swap',
  variable: '--font-wordmark-face',
});
const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  display: 'swap',
  variable: '--font-mono-face',
});

const SITE_TITLE = 'Meet in Asia | Coffee meetups and small-group hangouts';
const SITE_DESCRIPTION =
  'A weekly city board for public coffee meetups and small-group hangouts in Cebu City, Manila and Phnom Penh. Post a meetup, grab a seat, meet in person. 18+.';
const SHARE_IMAGE = { url: '/images/camille/hero.webp', width: 2000, height: 1125, alt: 'Meet in Asia: coffee meetups in Cebu City, Manila and Phnom Penh' };

export const metadata: Metadata = {
  metadataBase: new URL('https://meetin.asia'),
  title: { default: SITE_TITLE, template: '%s | Meet in Asia' },
  description: SITE_DESCRIPTION,
  applicationName: 'Meet in Asia',
  keywords: ['Cebu City meetups', 'Manila coffee meetups', 'Phnom Penh meetups', 'new in town', 'activities and walks', 'small group hangouts', 'make friends'],
  robots: { index: true, follow: true },
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Meet in Asia', statusBarStyle: 'default' },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: 'https://meetin.asia',
    siteName: 'Meet in Asia',
    type: 'website',
    locale: 'en_US',
    images: [SHARE_IMAGE],
  },
  twitter: { card: 'summary_large_image', title: SITE_TITLE, description: SITE_DESCRIPTION, images: [SHARE_IMAGE.url] },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FFFFFF',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en" className={`${sans.variable} ${accent.variable} ${wordmark.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <noscript>
          <style>{'[data-reveal],.reveal-line,.index-row::before,.index-row:last-child::after{opacity:1!important;transform:none!important}'}</style>
        </noscript>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-[6px] focus:bg-white focus:px-3 focus:py-2">
          Skip to content
        </a>
        <SiteHeader signedIn={Boolean(user)} />
        <main id="main" className="min-h-[60vh]">
          <RouteEnter>{children}</RouteEnter>
        </main>
        <SiteFooter />
        <PwaRegister />
        {/* Android app shell only (each renders nothing in a browser): Google sign-in return and the back button. */}
        <NativeAuthBridge />
        <NativeBackButton />
      </body>
    </html>
  );
}
