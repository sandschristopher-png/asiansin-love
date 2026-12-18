'use client';

import { useSyncExternalStore } from 'react';
import { cityName } from '@/lib/markets';
import { venueMapUrls } from '@/lib/board/maps';

function noopSubscribe() {
  return () => {};
}

function detectAppleDevice(): boolean {
  const ua = navigator.userAgent || '';
  const platform = (navigator.platform || '').toLowerCase();
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && (navigator.maxTouchPoints > 1 || platform.includes('mac')))
  );
}

/**
 * Tappable venue name plus quiet native map and GPS directions links. Detects Apple devices on the client so iPhone,
 * iPad, and Mac visitors get native Apple Maps alongside Google Maps; Android and desktop open Google Maps directly.
 */
export function VenueMapLinks({
  place,
  city,
  showCity = false,
}: {
  place: string;
  city?: string | null;
  showCity?: boolean;
}) {
  const isApple = useSyncExternalStore(noopSubscribe, detectAppleDevice, () => false);
  const urls = venueMapUrls(place, city);
  const primaryMap = isApple ? urls.appleSearch : urls.googleSearch;
  const primaryDirections = isApple ? urls.appleDirections : urls.googleDirections;

  return (
    <div className="space-y-1">
      <p className="text-[15px] text-ink-soft">
        <a
          href={primaryMap}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-ink underline decoration-[#0D1B1E]/25 decoration-1 underline-offset-4 transition-colors duration-150 hover:text-accent-strong hover:decoration-accent-strong"
          title={`Open ${urls.query} in Maps`}
        >
          {place}
        </a>
        {showCity && city ? <span> | {cityName(city)}</span> : null}
      </p>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
        <a href={primaryMap} target="_blank" rel="noopener noreferrer" className="link font-medium">
          {isApple ? 'Apple Maps' : 'Open in Maps'}
        </a>
        <span aria-hidden>·</span>
        <a href={primaryDirections} target="_blank" rel="noopener noreferrer" className="link font-medium">
          Get directions
        </a>
        {isApple && (
          <>
            <span aria-hidden>·</span>
            <a href={urls.googleSearch} target="_blank" rel="noopener noreferrer" className="link font-medium">
              Google Maps
            </a>
          </>
        )}
      </p>
    </div>
  );
}
