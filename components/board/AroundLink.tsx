'use client';

import { T } from '@/components/i18n/T';
import Link from 'next/link';
import { useSignedIn } from '@/lib/client/useSignedIn';
import type { CitySlug } from '@/lib/markets';

/** The way to the members page from a city board: straight there for a member, through Join for everyone else. */
export function AroundLink({ city }: { city: CitySlug }) {
  const signedIn = useSignedIn();
  if (signedIn) return <Link href={`/members/${city}`} className="btn-secondary"><T>See who is around</T></Link>;
  return (
    <span className={signedIn === null ? 'auth-pending' : undefined}>
      <Link href={`/join?returnTo=${encodeURIComponent(`/members/${city}`)}`} className="btn-secondary"><T>Join to see who is around</T></Link>
    </span>
  );
}
