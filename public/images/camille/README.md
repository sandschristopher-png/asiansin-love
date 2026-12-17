# Camille image slots

Camille is Meet in Asia's editorial brand host (mid-20s, relaxed cafe and street feel). She appears only in these
editorial slots. She is never a member, never in the member directory, never on a real table card, never on the city
cards, and never shown as a user profile. Every slot that shows her carries the line "Camille is our editorial host, not
a member" (or the same words in context) next to the photo.

Drop the final photos in by **overwriting these exact files** (same names, WebP). No code change is needed.
These paths are served with a short cache (next.config.ts), so a replaced photo shows up without renaming.

| File | Where it shows | Size to export | Framing |
| --- | --- | --- | --- |
| `hero.webp` | Homepage hero grid (tall anchor, 4:3 on phones) and the share image | 2000 x 1125 (16:9) | Subject at the right of the frame (the hero focuses at 94% horizontally) |
| `sample-matcha.webp` | Homepage sample table card, left half of the photo strip | 800 x 800 (1:1) | Iced matcha at a cafe, no other identifiable faces |
| `sample-park.webp` | Homepage sample table card, right half of the photo strip | 800 x 800 (1:1) | Easy park hangout, head to feet in frame |
| `host-card.webp` | /join, beside the sign-in form, with the "editorial host, not a member" note | 960 x 1200 (4:5) | Waist-up, relaxed, cafe or street |

Export notes: WebP, quality 80 to 85, sRGB, EXIF stripped, under 400 KB each.

The sample table card (components/board/SampleMeetupCard.tsx) is marked "Sample table", has no Met IRL count, does not
link to a real table and keeps the caption directly under it.

Current files (the site uses exactly these five photos):

- `hero.webp`: Camille in the denim jacket at an outdoor cafe table with an iced coffee, 2000 x 1125. The tall anchor of
  the homepage hero grid (focused on her at the right) and the share image.
- `host-card.webp`: chin on hands at a cafe table, waist-up 4:5 crop, 960 x 1200. /join.
- `sample-matcha.webp`: iced matcha on a cafe terrace, 800 x 800. The background diners are blurred and the crop stops
  above the cup's pseudo-logo.
- `sample-park.webp`: sitting on the grass in a city park with a mat and bottle, 800 x 800. Also the lower right frame of
  the homepage hero grid (4:3, top-aligned).
- `../hero/park-walk.webp`: Camille and a friend on a tree-lined park path, 1440 x 1080 (4:3). Homepage hero grid.

All five got the same light phone-camera pass so they read as real photos while staying clean: subtle skin texture on
Camille, a slightly softer background, a muted grade, lens shading and very light grain. Keep the grain light: this is
a professional site, not a film look. If a file is ever missing, the components fall back to a flat `#EEF5F5` panel.

The city cards use the flat Dark Cyan illustrations in `public/images/cities/` (`cebu.webp`, `manila.webp`,
`phnom-penh.webp`, 1200 x 900).
