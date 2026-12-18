# Editorial photos

Camille is the editorial host of Meet in Asia, never a member. Every photo of her carries a caption that says so, and no
one pictured in an editorial photo is a member.

Every photo renders uncropped at its natural aspect ratio (`components/site/EditorialPhoto.tsx`: `w-full h-auto`, no
`object-cover`, no aspect box). Width comes from the grid column or a `max-w-*`. To change a photo, replace the file with
the full frame and update its `width` and `height` props.

| File | Where | Size |
| --- | --- | --- |
| `camille/hero.webp` | Homepage hero (right column on desktop, top on phones) and the share image | 2000 x 1125 |
| `hero/park-solo.webp` | Homepage sand band, beside the 01 / 02 / 03 rules | 1200 x 1600 |
| `hero/park-walk.webp` | Homepage "Real casual meetups" band (gym-clothes park selfie) | 1200 x 1600 |
| `camille/matcha.webp` | /join, desktop only, under the charcoal-teal scrim and overlay type | 1400 x 1400 |

Processing: a light phone-camera pass only (soft grain, gentle skin texture). Keep it subtle: this is a professional site.
Do not add a second close-up of the same face anywhere on the site.

City cards use real, freely licensed photos from Wikimedia Commons in `public/cities/` (`cebu.webp`, `manila.webp`,
`phnom-penh.webp`, 1200 x 900, metadata stripped, otherwise unedited). Each card shows the photographer and license, and
/cities links the source pages and licenses. The size, alt text and credit live in `lib/markets.ts`; a city with
`imageSize: null` falls back to a neutral placeholder.
