# Editorial photos

Camille is the editorial host of Meet in Asia, never a member. The site footer says so once
(`components/site/SiteFooter.tsx`); photos carry no repeated caption.

Every photo renders uncropped at its natural ratio (`w-full h-auto` with explicit width and height, 8px corners): no
`object-cover`, aspect-ratio boxes or fixed heights. Homepage order: 1. the cafe hero (denim jacket), 2.
Camille alone in the park beside How it works, 3. two friends at the cinema, 4. Camille and a friend after a walk.

| File | Where | Size |
| --- | --- | --- |
| `camille/hero.webp` | Homepage hero (photo 1), and the share image | 2000 x 1125 |
| `hero/park-solo.webp` | Homepage, beside How it works (photo 2) | 1200 x 1600 |
| `hero/park-walk.webp` | Homepage, beside "Two people, or a small group." (photo 4) | 1200 x 1600 |
| `camille/cinema.webp` | Homepage, beside "Meet up for a movie." (photo 3) | 1440 x 1080 (4:3) |
| `camille/matcha.webp` | Not on the homepage any more; kept in the repo for now | 1400 x 1400 |

Processing: a light phone-camera pass only (soft grain, gentle skin texture). Keep it subtle: this is a professional site.
Do not add a second close-up of the same face anywhere on the site.

City cards use real, freely licensed photos from Wikimedia Commons in `public/cities/` (`cebu.webp`, `manila.webp`,
`phnom-penh.webp`, 1200 x 900, metadata stripped, otherwise unedited). The photographers and licenses are consolidated on
one line in the site footer, and /cities links the source pages and licenses. The size, alt text and credit live in `lib/markets.ts`; a city with
`imageSize: null` falls back to a neutral placeholder.
