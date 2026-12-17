/** True for a RIFF/WEBP file with no EXIF or XMP chunk (the browser re-encodes on a canvas, which drops camera metadata). */
export function cleanWebp(buf: Uint8Array): boolean {
  if (buf.length < 16) return false;
  const ascii = (o: number, n: number) => String.fromCharCode(...buf.subarray(o, o + n));
  if (ascii(0, 4) !== 'RIFF' || ascii(8, 4) !== 'WEBP') return false;
  let o = 12;
  while (o + 8 <= buf.length) {
    const fourcc = ascii(o, 4);
    const size = (buf[o + 4] | (buf[o + 5] << 8) | (buf[o + 6] << 16) | (buf[o + 7] << 24)) >>> 0;
    if (fourcc === 'EXIF' || fourcc === 'XMP ') return false;
    o += 8 + size + (size % 2);
  }
  return true;
}
