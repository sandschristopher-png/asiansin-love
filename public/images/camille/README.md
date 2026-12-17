# Camille image slots

Camille is Meet in Asia's editorial brand host (mid-20s, relaxed cafe and street feel). She appears only in these
editorial slots. She is never a member, never in the member directory, never on a real table card, never on the city
cards, and never shown as a user profile. Every slot that shows her carries the line "Camille is our editorial host, not
a member" (or the same words in context) next to the photo.

Drop the final photos in by **overwriting these exact files** (same names, WebP). No code change is needed.
These paths are served with a short cache (next.config.ts), so a replaced photo shows up without renaming.

| File | Where it shows | Size to export | Framing |
| --- | --- | --- | --- |
| `hero.webp` | Homepage hero, full bleed, under a dark scrim | 2000 x 1125 or larger (16:9) | Subject right of centre (the hero focuses at 72% horizontally; on phones the photo is a band above the headline), calm background on the left for the headline |
| `sample-matcha.webp` | Homepage sample table card, left half of the photo strip | 800 x 800 (1:1) | Iced matcha at a cafe, no other identifiable faces |
| `sample-park.webp` | Homepage sample table card, right half of the photo strip | 800 x 800 (1:1) | Easy park hangout, head to feet in frame |
| `host-card.webp` | /join, beside the sign-in form, with the "editorial host, not a member" note | 960 x 1200 (4:5) | Waist-up, relaxed, cafe or street |

Export notes: WebP, quality 80 to 85, sRGB, EXIF stripped, under 400 KB each.

The sample table card (components/board/SampleMeetupCard.tsx) is marked "Sample table", has no Met IRL count, does not
link to a real table and keeps the caption directly under it.

Current files (the site uses exactly these five photos):

- `hero.webp`: Camille in the denim jacket at an outdoor cafe table with an iced coffee, 2000 x 1125. Homepage hero
  (shown 4:5, focused on her at the right) and the share image.
- `host-card.webp`: chin on hands at a cafe table, waist-up 4:5 crop, 960 x 1200. /join.
- `sample-matcha.webp`: iced matcha on a cafe terrace, 800 x 800. The background diners are blurred and the crop stops
  above the cup's pseudo-logo.
- `sample-park.webp`: sitting on the grass in a city park with a mat and bottle, 800 x 800.
- `../hero/park-walk.webp`: Camille and a friend on a tree-lined park path, 960 x 1200 (4:5). Homepage "Who it's for"
  section, captioned "Photos: Camille, our editorial host. No one pictured is a member."

All five got the same phone-camera pass so they read as real phone photos: skin texture on Camille (pores, fine relief,
uneven tone), a slightly softer background, a muted grade, lens shading, a faint colour fringe, sensor grain and a JPEG
round trip. If a file is ever missing, the components fall back to a flat `#EEF5F5` panel.

The city cards use the flat Dark Cyan illustrations in `public/images/cities/` (`cebu.webp`, `manila.webp`,
`phnom-penh.webp`, 1200 x 900).
