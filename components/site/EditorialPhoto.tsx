import Image from 'next/image';

/**
 * A photo at its full natural aspect ratio: never cropped, never forced into an aspect box or a fixed height. Width comes
 * from the parent (grid column or max-w-*), height follows the image (w-full h-auto). The frame is a soft 24px rounded
 * card with a faint hairline; on hover the image zooms 1.03x inside the frame (.photo-zoom). One quiet 12px caption line sits below.
 */
export function EditorialPhoto({
  src,
  alt,
  width,
  height,
  sizes,
  caption,
  priority = false,
  onNight = false,
}: {
  src: string;
  alt: string;
  /** Intrinsic pixel size of the file, so the browser reserves the right height before it loads. */
  width: number;
  height: number;
  sizes: string;
  caption?: string;
  priority?: boolean;
  onNight?: boolean;
}) {
  return (
    <>
      <div className={`photo-zoom overflow-hidden rounded-[24px] border ${onNight ? 'border-white/15' : 'border-black/[0.06]'} bg-mist`}>
        <Image src={src} alt={alt} width={width} height={height} sizes={sizes} priority={priority} className="block h-auto w-full" />
      </div>
      {caption && <figcaption className={`mt-3 text-xs ${onNight ? 'text-[#F7F8F7]/60' : 'text-muted'}`}>{caption}</figcaption>}
    </>
  );
}
