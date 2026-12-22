// Exports the favicon and app icons: a lowercase "m." on a soft mint squircle tile.
//   node scripts/export-favicon.mjs
//
// The "m" and "." are read straight from scripts/fonts/PlusJakartaSans-ExtraBold.ttf (Tokotype, SIL OFL, see
// scripts/fonts/PlusJakartaSans-OFL.txt) with opentype.js and written as SVG path data, so no browser or OS has to
// resolve a font. Both glyphs keep their real advance and sidebearing, so the pair reads like the wordmark's last
// letters.
//
//   tile    #D0E4D2 soft mint, rx 24 on a 100 x 100 viewBox
//   "m"     #383D3B ink
//   "."     #446B50 accent green
//
// The pair is centred on its own ink box (the "m" x-height box; the period sits on the same baseline) and fills about
// 84% of the tile width (90% in the 16 px favicon), so the mark reads large and clear in a browser tab.
//
// This replaces the icon outputs of export-icons.mjs (the older "M" tile), including google-oauth-logo.png,
// badge-72.png, and the transparent mark/wordmark PNGs.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import opentype from 'opentype.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = (rel) => path.join(ROOT, rel);

const TILE = '#D0E4D2';
const INK = '#383D3B';
const PINE = '#446B50';

const fontBuf = readFileSync(out('scripts/fonts/PlusJakartaSans-ExtraBold.ttf'));
const font = opentype.parse(fontBuf.buffer.slice(fontBuf.byteOffset, fontBuf.byteOffset + fontBuf.byteLength));

const r2 = (n) => Math.round(n * 100) / 100;

/** SVG path data for "m" and "." laid out at `size` px with the baseline at y = 0, plus the pair's ink box. */
function layout(size) {
  const m = font.charToGlyph('m');
  const dot = font.charToGlyph('.');
  const k = size / font.unitsPerEm;
  const mPath = m.getPath(0, 0, size);
  const kern = font.getKerningValue(m, dot) * k;
  const dotPath = dot.getPath(m.advanceWidth * k + kern, 0, size);
  const a = mPath.getBoundingBox();
  const b = dotPath.getBoundingBox();
  return { mPath, dotPath, box: { x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) } };
}

/**
 * The mark in a 100 x 100 box. `width` is the pair's ink width as a share of the box; `tile` draws the rounded tile
 * (false leaves a full-bleed square for Apple and maskable icons, whose platforms cut their own shape).
 */
function svg({ width = 0.84, tile = true, bgFill = TILE, mFill = INK, dotFill = PINE } = {}) {
  const probe = layout(100);
  const s = (100 * width) / (probe.box.x2 - probe.box.x1) * 100;
  const { mPath, dotPath, box } = layout(s);
  const dx = 50 - (box.x1 + box.x2) / 2;
  const dy = 50 - (box.y1 + box.y2) / 2;
  const move = (p) => {
    for (const c of p.commands) {
      for (const [x, y] of [['x', 'y'], ['x1', 'y1'], ['x2', 'y2']]) {
        if (c[x] !== undefined) { c[x] = r2(c[x] + dx); c[y] = r2(c[y] + dy); }
      }
    }
    return p.toPathData(2);
  };
  const bg = bgFill === null
    ? ''
    : tile
      ? `<rect width="100" height="100" rx="24" fill="${bgFill}"/>`
      : `<rect width="100" height="100" fill="${bgFill}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  ${bg}
  <path d="${move(mPath)}" fill="${mFill}"/>
  <path d="${move(dotPath)}" fill="${dotFill}"/>
</svg>
`;
}

/** 1024 x 240 transparent wordmark lockup: lowercase "meet in asia" in ink + "." in accent green (-0.035em tracking). */
function wordmarkSvg() {
  const W = 1024;
  const H = 240;
  const size = 150;
  const opts = { kerning: true, letterSpacing: -0.035, features: { liga: true, rlig: true } };
  const text = 'meet in asia';
  const main = font.getPath(text, 0, 0, size, opts);
  const adv = font.getAdvanceWidth(text, size, opts);
  const dot = font.getPath('.', adv, 0, size, opts);
  const boxA = main.getBoundingBox();
  const boxB = dot.getBoundingBox();
  const x1 = Math.min(boxA.x1, boxB.x1);
  const x2 = Math.max(boxA.x2, boxB.x2);
  const y1 = Math.min(boxA.y1, boxB.y1);
  const y2 = Math.max(boxA.y2, boxB.y2);
  const scale = Math.min((W * 0.92) / (x2 - x1), (H * 0.84) / (y2 - y1));
  const tx = W / 2 - ((x1 + x2) / 2) * scale;
  const ty = H / 2 - ((y1 + y2) / 2) * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})">
    <path d="${main.toPathData(2)}" fill="${INK}"/>
    <path d="${dot.toPathData(2)}" fill="${PINE}"/>
  </g>
</svg>
`;
}

const png = (markup, w, h = w) =>
  sharp(Buffer.from(markup), { density: Math.max(72, (Math.max(w, h) / 100) * 72 * 4) })
    .resize(w, h)
    .png()
    .toBuffer();

/** .ico container holding PNG images (read by every browser that requests favicon.ico). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

const tile = svg();
const tileSmall = svg({ width: 0.9 }); // 16 px only: the pair nearly edge to edge so the three stems of the "m" stay open
const fullBleed = svg({ tile: false, width: 0.8 }); // iOS rounds its own corners, so keep a little more margin
const maskable = svg({ tile: false, width: 0.64 }); // still inside Android's 80% safe-zone circle
const oauthTile = svg({ width: 0.76, tile: true }); // fits both square OAuth previews and Google's circular consent avatar
const transparentMark = svg({ width: 0.84, bgFill: null });
const whiteTransparentMark = svg({ width: 0.84, bgFill: null, mFill: '#FFFFFF', dotFill: '#FFFFFF' });
const oauthPng = await sharp(await png(oauthTile, 512)).flatten({ background: '#FFFFFF' }).png().toBuffer();

const onlyBrand = process.argv.includes('--oauth-only');

const FAVICON_OUTPUTS = [
  ['app/icon.svg', tile],
  ['public/favicon.svg', tile],
  ['public/icon.svg', tile],
  ['app/favicon.ico', ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(size === 16 ? tileSmall : tile, size) }))))],
  ['app/apple-icon.png', await png(fullBleed, 180)],
  ['public/apple-touch-icon.png', await png(fullBleed, 180)],
  ['public/icon-192.png', await png(tile, 192)],
  ['public/icon-512.png', await png(tile, 512)],
  ['public/icon-192-maskable.png', await png(maskable, 192)],
  ['public/icon-512-maskable.png', await png(maskable, 512)],
];

const BRAND_OUTPUTS = [
  ['public/google-oauth-logo.png', oauthPng],
  ['public/badge-72.png', await png(whiteTransparentMark, 72)],
  ['public/logo-mark-transparent.png', await png(transparentMark, 512)],
  ['public/logo-mark-white-transparent.png', await png(whiteTransparentMark, 512)],
  ['public/logo-wordmark-transparent.png', await sharp(Buffer.from(wordmarkSvg()), { density: 300 }).resize(1024, 240).png().toBuffer()],
];

const OUTPUTS = onlyBrand ? BRAND_OUTPUTS : [...FAVICON_OUTPUTS, ...BRAND_OUTPUTS];

for (const [rel, data] of OUTPUTS) {
  writeFileSync(out(rel), data);
  console.log(`wrote ${rel}`);
}
