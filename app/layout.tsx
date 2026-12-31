import { LanguageOffer } from '@/components/i18n/LanguageOffer';
import { T } from '@/components/i18n/T';
import { LiveAlerts } from '@/components/feedback/LiveAlerts';
import { ChatHost } from '@/components/chat/ChatHost';
import { TopBanner } from '@/components/feedback/TopBanner';
import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Noto_Sans_Khmer, Noto_Sans_Thai, Plus_Jakarta_Sans } from 'next/font/google';
import PwaRegister from '@/components/PwaRegister';
import { ImageProtection } from '@/components/ImageProtection';
import { SmoothScroll } from '@/components/SmoothScroll';
import { NativeAuthBridge } from '@/components/NativeAuthBridge';
import { NativeBackButton } from '@/components/NativeBackButton';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { RouteEnter } from '@/components/site/RouteEnter';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { EarlyState } from '@/components/site/EarlyState';
import { siteJsonLd } from '@/lib/seo/boardSchema';
import { shareImage } from '@/lib/seo/pageMeta';
import { PALETTE } from '@/lib/palette';
import './globals.css';
import './i18n.css';

// Plus Jakarta Sans for the wordmark, headings, UI, nav, body copy and metadata (dates, times and counts use tabular-nums).
// Headings stay upright: no italic serif accent words. JetBrains Mono strictly for short codes such as CB-4K.
const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});
const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600'],
  display: 'swap',
  variable: '--font-mono-face',
});

// Fallbacks for the two scripts Plus Jakarta Sans does not have (app/i18n.css).
const khmer = Noto_Sans_Khmer({ subsets: ['khmer'], variable: '--font-khmer', display: 'swap', preload: false, adjustFontFallback: false });
const thai = Noto_Sans_Thai({ subsets: ['thai'], variable: '--font-thai', display: 'swap', preload: false, adjustFontFallback: false });

const SITE_TITLE = 'Meet in Asia | Local meetups and small-group hangouts';
const SITE_DESCRIPTION =
  'A free public hangout board for locals, newcomers, and travelers in Metro Manila, Cebu City, Phnom Penh, Bangkok, and Chiang Mai. Small groups. 18+.';
const SHARE_IMAGE = shareImage();

export const metadata: Metadata = {
  metadataBase: new URL('https://meetin.asia'),
  title: { default: SITE_TITLE, template: '%s | Meet in Asia' },
  description: SITE_DESCRIPTION,
  applicationName: 'Meet in Asia',
  keywords: [
    'Metro Manila meetups',
    'Manila social groups',
    'Makati coffee and coworking meetups',
    'BGC social hangouts',
    'Cebu City meetups',
    'IT Park Cebu hangouts',
    'Phnom Penh meetups',
    'BKK1 Phnom Penh social club',
    'Riverside Phnom Penh hangouts',
    'Tuol Tom Poung meetups',
    'Bangkok meetups',
    'Bangkok small group hangouts',
    'Chiang Mai meetups',
    'Nimman Chiang Mai hangouts',
    'new in town',
    'activities and walks',
    'small group hangouts',
    'make friends in Southeast Asia',
  ],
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
  themeColor: PALETTE.canvas,
};

/** The same for every visitor, so public pages can be saved and served at once: never read the session here. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${sans.variable} ${mono.variable} ${khmer.variable} ${thai.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <EarlyState />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: siteJsonLd() }} />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-[6px] focus:bg-white focus:px-3 focus:py-2">
          <T>Skip to content</T>
        </a>
        <MotionProvider>
          <SiteHeader />
          <LanguageOffer />
          <main id="main" className="min-h-[60vh]">
            <RouteEnter>{children}</RouteEnter>
          </main>
          <SiteFooter />
          <ChatHost />
          <TopBanner />
          <LiveAlerts />
        </MotionProvider>
        <SmoothScroll />
        <ImageProtection />
        <PwaRegister />
        {/* Android app shell only (each renders nothing in a browser): Google sign-in return and the back button. */}
        <NativeAuthBridge />
        <NativeBackButton />
      </body>
    </html>
  );
}
