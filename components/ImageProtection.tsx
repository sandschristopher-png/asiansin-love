'use client';

import { useEffect } from 'react';

function isProtectedPhotoTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.tagName === 'IMG' || target.closest('[data-protect-photo]') !== null;
}

export function ImageProtection() {
  useEffect(() => {
    const block = (event: Event) => {
      if (isProtectedPhotoTarget(event.target)) {
        event.preventDefault();
      }
    };
    document.addEventListener('contextmenu', block);
    document.addEventListener('dragstart', block);
    return () => {
      document.removeEventListener('contextmenu', block);
      document.removeEventListener('dragstart', block);
    };
  }, []);

  return null;
}
