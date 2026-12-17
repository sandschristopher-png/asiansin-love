import type { Metadata } from 'next';
import { getBoard, getSpots } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { isCitySlug, type CitySlug } from '@/lib/markets';
import { SpotMapView } from './SpotMapView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Spot map: public cafes, parks and restaurants',
  description: 'Every table on Meet in Asia meets at a listed public venue. See the cafes, parks and restaurants in Cebu City, Manila and Phnom Penh, and the tables open there this week.',
  alternates: { canonical: 'https://meetin.asia/map' },
};

type Props = { searchParams: Promise<{ city?: string; spot?: string }> };

export default async function MapPage({ searchParams }: Props) {
  const { city: rawCity, spot: rawSpot } = await searchParams;
  const [spots, tables] = await Promise.all([getSpots(null), getBoard(null, 120)]);
  const bySlug = rawSpot ? spots.find((s) => s.slug === rawSpot || s.id === rawSpot) : undefined;
  const city: CitySlug = bySlug?.city ?? (isCitySlug(rawCity) ? rawCity : 'cebu-city');
  return (
    <>
      {previewFixturesOn() && <PreviewNotice />}
      <h1 className="sr-only">Spot map</h1>
      <SpotMapView spots={spots} tables={tables} initialCity={city} initialSpot={bySlug?.id ?? null} />
      <section className="mx-auto max-w-[1200px] px-4 py-8 text-sm leading-relaxed text-ink-soft md:px-6">
        <p>
          Tables meet only at listed public places: cafes, parks and restaurants with other people around. Pins mark the
          venue, never a member. Check-in compares your position with the venue on our server and keeps only a yes or no.
        </p>
      </section>
    </>
  );
}
