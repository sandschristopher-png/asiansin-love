# Camille image slots

Camille is Meet in Asia's editorial brand host (mid-20s, relaxed cafe and street feel). She appears only in these
editorial slots. She is never a member, never in the member directory, and never shown as a user profile.

Drop the final photos in by **overwriting these exact files** (same names, WebP). No code change is needed.
These paths are served with a short cache (next.config.ts), so a replaced photo shows up without renaming.

| File | Where it shows | Size to export | Framing |
| --- | --- | --- | --- |
| `hero.webp` | Homepage hero, full bleed, under a dark scrim | 2400 x 1350 (16:9) | Subject right of centre (the hero focuses at 72% horizontally; on phones the photo is a band above the headline), calm background on the left for the headline |
| `cebu.webp` | Cebu City lounge card | 1200 x 900 (4:3) | Cafe or street scene in Cebu, no other identifiable faces |
| `manila.webp` | Manila lounge card | 1200 x 900 (4:3) | Park or walkable street, Makati or BGC |
| `phnom-penh.webp` | Phnom Penh lounge card | 1200 x 900 (4:3) | Riverside or cafe street, BKK1 |
| `host-card.webp` | "How it stays clean" band, Camille's host note | 960 x 1200 (4:5) | Waist-up, relaxed, cafe or street |

Export notes: WebP, quality 80 to 85, sRGB, EXIF stripped, under 400 KB each.

Current files:

- `hero.webp`: Camille in the denim jacket at a cafe table, 2000 x 1125, focal point at 72% horizontally.
- `host-card.webp`: Camille at an outdoor cafe table, chin on hands, 4:5 waist-up crop. The pseudo-text on the glass rim
  was softened.
- `cebu.webp`: Camille with an iced matcha on a cafe terrace. The two background diners' faces are blurred (slot rule: no
  other identifiable faces) and the crop stops above the cup's pseudo-logo.
- `manila.webp`: Camille seated on the grass in a city park, cropped from head to crossed legs with the mat and bottle.
- `phnom-penh.webp`: still the flat Dark Cyan illustration until a riverside or BKK1 cafe photo exists.

All photo slots got a light luminance grain (stronger in shadows, like a phone sensor) so they do not read as perfectly
clean renders. If a file is ever missing, the components fall back to a flat `#EEF5F5` panel.
