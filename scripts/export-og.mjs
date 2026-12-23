/**
 * Share preview images, 1200 x 630 JPEG: public/og/<city>.jpg (the city photo above a flat paper strip with the city name
 * and the photo credit its CC BY-SA license asks for) and public/og/home.jpg (the homepage photo, cropped).
 * Counts never appear, so an image cannot go stale. Static files: chat apps and Reddit fetch them without a server render.
 * Files are cached for a year, so a changed image needs a new file name (lib/seo/pageMeta.ts).
 *   node scripts/export-og.mjs
 */
import fs from 'node:fs';
import opentype from 'opentype.js';
import sharp from 'sharp';
import { MARKETS } from '../lib/markets.ts';
import { PALETTE } from '../lib/palette.ts';

const W = 1200;
const H = 630;
const STRIP = 132;
/** Top edge of the crop in each 1200 x 900 photo, chosen so the skyline stays whole. */
const TOP = { manila: 110, 'cebu-city': 290, 'phnom-penh': 180 };
const font = (f) => {
  const b = fs.readFileSync(`assets/fonts/${f}`);
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const bold = font('plus-jakarta-sans-latin-800-normal.woff');
const regular = font('plus-jakarta-sans-latin-400-normal.woff');
const text = (f, s, x, y, size, fill) => `<path d="${f.getPath(s, x, y, size).toPathData(2)}" fill="${fill}"/>`;

fs.mkdirSync('public/og', { recursive: true });
for (const m of MARKETS) {
  const photo = await sharp(`public${m.image}`).resize(W).extract({ left: 0, top: TOP[m.slug], width: W, height: H - STRIP }).toBuffer();
  const credit = `Photo: ${m.imageCredit.author}, ${m.imageCredit.license}, cropped`;
  const cw = regular.getAdvanceWidth(credit, 20);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${STRIP}"><rect width="${W}" height="${STRIP}" fill="${PALETTE.canvas}"/>${text(bold, m.name, 48, 88, 64, PALETTE.ink)}${text(regular, credit, W - 48 - cw, 84, 20, PALETTE.muted)}</svg>`;
  await sharp({ create: { width: W, height: H, channels: 3, background: PALETTE.canvas } })
    .composite([{ input: photo, left: 0, top: 0 }, { input: Buffer.from(svg), left: 0, top: H - STRIP }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(`public/og/${m.slug}.jpg`);
}
await sharp('public/images/camille/hero.webp').resize(W, H, { fit: 'cover', position: 'centre' }).jpeg({ quality: 86, mozjpeg: true }).toFile('public/og/home.jpg');
