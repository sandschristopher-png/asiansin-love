import sharp from 'sharp';
import { cleanWebp } from '@/lib/board/webp';

const MAX_SIDE = 1080;
const FORMATS = ['jpeg', 'png', 'webp'];

/**
 * The WebP to store for an uploaded photo, or null when it is not a usable photo. A clean WebP from the browser is kept as
 * it is. Safari cannot make WebP, so it sends a JPEG, which is turned upright, resized and re-encoded here. sharp writes no
 * EXIF, GPS or XMP unless asked to.
 */
export async function toStoredWebp(buf: Uint8Array): Promise<Uint8Array | null> {
  try {
    const image = sharp(buf, { limitInputPixels: 40_000_000 });
    const { format } = await image.metadata();
    if (!format || !FORMATS.includes(format)) return null;
    if (format === 'webp' && cleanWebp(buf)) return buf;
    const out = await image.rotate().resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    return new Uint8Array(out);
  } catch {
    return null;
  }
}
