'use client';

import Image from 'next/image';
import { useState } from 'react';

/**
 * An editorial photo shown whole: never cropped, no forced aspect ratio, no object-cover. The image renders at its own
 * natural ratio (`w-full h-auto`) and the container's width (max-w-*) sets its size. `width`/`height` are the file's
 * intrinsic size and only reserve layout space before it loads. If a slot's file has not been added yet, a quiet neutral
 * panel holds the space instead of a broken image. The one-line caption sits below in 12px muted slate.
 */
export function Photo({
  src,
  alt,
  width,
  height,
  caption,
  sizes = '100vw',
  priority = false,
  className = '',
  children,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** Optional overlay (scrim and type) laid over the whole, uncropped photo. */
  children?: React.ReactNode;
}) {
  const [missing, setMissing] = useState(false);
  return (
    <figure className={`min-w-0 ${className}`}>
      <div className="photo-frame relative">
        {missing ? (
          <div className="w-full" style={{ aspectRatio: `${width} / ${height}` }} role="img" aria-label={alt} />
        ) : (
          <Image src={src} alt={alt} width={width} height={height} sizes={sizes} priority={priority} className="h-auto w-full" onError={() => setMissing(true)} />
        )}
        {children}
      </div>
      {caption && <figcaption className="photo-caption">{caption}</figcaption>}
    </figure>
  );
}
