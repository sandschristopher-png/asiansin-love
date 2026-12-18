'use client';

import Image from 'next/image';
import { useState } from 'react';

/**
 * City card photo slot (public/cities/*.webp, 16:10). Until the real photo is added, a clean neutral panel holds the
 * space, so the name, country, neighborhood line and counts below always line up across the three cards.
 */
export function CityPhoto({ src, alt, priority = false }: { src: string; alt: string; priority?: boolean }) {
  const [missing, setMissing] = useState(false);
  return (
    <div className="relative w-full bg-[#ECEEEC]">
      {missing ? (
        <div className="aspect-[16/10] w-full" aria-hidden />
      ) : (
        <Image src={src} alt={alt} width={1600} height={1000} sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 100vw" priority={priority} className="h-auto w-full" onError={() => setMissing(true)} />
      )}
    </div>
  );
}
