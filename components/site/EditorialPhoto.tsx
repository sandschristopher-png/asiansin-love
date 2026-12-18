import Image from 'next/image';

/**
 * An editorial portrait photo in the homepage's one photo frame: 3:4, soft 24px corners, a faint hairline, cover-filled
 * and anchored to the top so faces are never clipped. Every homepage portrait uses this frame, so the photos line up at
 * the same shape and size on phones and desktop. On hover the image zooms 1.03x inside the frame (.photo-zoom).
 */
export function EditorialPhoto({
  src,
  alt,
  sizes,
  caption,
  priority = false,
}: {
  src: string;
  alt: string;
  sizes: string;
  caption?: string;
  priority?: boolean;
}) {
  return (
    <>
      <div className="photo-zoom relative aspect-[3/4] w-full overflow-hidden rounded-[24px] border border-black/[0.06] bg-mist">
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover object-top" />
      </div>
      {caption && <figcaption className="mt-3 text-xs text-muted">{caption}</figcaption>}
    </>
  );
}
