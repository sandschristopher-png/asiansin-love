# Photo slots

Camille is Meet in Asia's editorial brand host. She is never a member, never on a real meetup card, never on the city
cards, and every photo of her carries a one-line caption saying so (or "Editorial photo, not members").

**Photos are never cropped.** Every slot renders the file whole at its natural aspect ratio (`w-full h-auto`, no
`object-cover`, no forced aspect box); the column or a `max-w-*` sets the size. Export at the ratio you want shown.
Never show two photos with the same copied face. Drop a new file in by overwriting or adding the exact path below; until
a file exists, its slot shows a quiet neutral panel.

| File | Where it shows |
| --- | --- |
| `/images/camille/hero.webp` (2000 x 1125) | Homepage hero (top on phones, right column from lg) and the share image |
| `/images/camille/sample-park.webp` (800 x 800) | Homepage "Public places and weekly reset" band (solo, sitting on the grass) |
| `/images/hero/park-walk.webp` (1440 x 1080) | Homepage "Real casual meetups" band (gym-clothes park selfie with a friend) |
| `/images/home/walking-park.webp` (not added yet, 4:5 suggested) | Homepage "Small groups, not swiping" band (walking together in the park) |
| `/images/home/group-cafe.webp` (not added yet, 3:2 suggested) | Homepage closing band (small group at a cafe) |
| `/images/camille/sample-matcha.webp` (800 x 800) | /join, desktop only, with the editorial overlay |
| `/cities/cebu.webp`, `/cities/manila.webp`, `/cities/phnom-penh.webp` (not added yet, 16:10 suggested) | City cards on the homepage and /cities |

`host-card.webp` is the same denim cafe scene as `hero.webp` (same face, same outfit), so it is not shown anywhere.

Export notes: WebP, quality 80 to 85, sRGB, EXIF stripped, under 400 KB each. Keep any phone-camera grain light.
