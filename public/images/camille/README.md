# Editorial photos

Camille is the editorial host of Meet in Asia, never a member. Every photo of her carries a caption that says so, and no
one pictured in an editorial photo is a member.

The homepage photo order is fixed: 1. the cafe hero (full-bleed, anchored to the top), 2. Camille alone in the park,
beside How it works, 3. Camille and a friend in the "Real casual meetups" section. Photos 2 and 3 share one frame
(`components/site/EditorialPhoto.tsx`: 3:4, 24px corners, `object-cover object-top`), so keep replacements as 3:4
portraits with faces in the upper part of the frame.

| File | Where | Size |
| --- | --- | --- |
| `camille/hero.webp` | Homepage hero, full-bleed (photo 1), and the share image | 2000 x 1125 |
| `hero/park-solo.webp` | Homepage, beside How it works (photo 2) | 1200 x 1600 |
| `hero/park-walk.webp` | Homepage "Real casual meetups" section (photo 3) | 1200 x 1600 |
| `camille/matcha.webp` | /join, desktop only, under the charcoal-teal scrim and overlay type | 1400 x 1400 |

Processing: a light phone-camera pass only (soft grain, gentle skin texture). Keep it subtle: this is a professional site.
Do not add a second close-up of the same face anywhere on the site.

City cards use real, freely licensed photos from Wikimedia Commons in `public/cities/` (`cebu.webp`, `manila.webp`,
`phnom-penh.webp`, 1200 x 900, metadata stripped, otherwise unedited). Each card shows the photographer and license, and
/cities links the source pages and licenses. The size, alt text and credit live in `lib/markets.ts`; a city with
`imageSize: null` falls back to a neutral placeholder.
