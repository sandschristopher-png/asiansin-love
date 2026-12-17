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

Current files:

- `hero.webp`: Camille in the denim jacket at a cafe table, 2000 x 1125.
- `sample-matcha.webp`: iced matcha on a cafe terrace. The two background diners' faces are blurred and the crop stops
  above the cup's pseudo-logo.
- `sample-park.webp`: seated on the grass in a city park with a mat and bottle.
- `host-card.webp`: outdoor cafe table, chin on hands, waist-up crop. The pseudo-text on the glass rim was softened, and
  her face, neck and hands got the same skin texture pass as the hero photos. Also the large right slot of the homepage hero.

All photos got a light luminance grain (stronger in shadows, like a phone sensor) so they do not read as perfectly clean
renders. If a file is ever missing, the components fall back to a flat `#EEF5F5` panel.

The city cards use the flat Dark Cyan illustrations in `public/images/cities/` (`cebu.webp`, `manila.webp`,
`phnom-penh.webp`, 1200 x 900).

Homepage hero photos live in `public/images/hero/`:

- `cafe-group.webp` (1500 x 1000, 3:2): the main hero photo, a group selfie at an outdoor cafe table with Camille and
  four others. Shown under the buttons at every width, with real alt text.
- `park-selfie.webp` (960 x 1200, 4:5): Camille with a second person on a park path, top of the left column from lg up.
  The right column's large slot reuses `host-card.webp` (Camille on her own).

The hero caption reads "Photos: Camille, our editorial host. No one pictured is a member." All three got a phone-camera
pass: added skin texture on Camille and the other generated faces (pores, fine relief, uneven tone), a softer background,
slight wide-lens edge stretch on the group shot, a mild grade, lens shading and sensor grain.
