import type { Metadata } from 'next';
import { Suspense } from 'react';
import { pageMeta } from '@/lib/seo/pageMeta';
import { MeetupsBoard, MeetupsBoardView } from '@/components/board/MeetupsBoard';
import { PreviewNotice } from '@/components/site/SectionHeading';
import { getBoard } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';

/** One saved copy for everyone, remade when the board changes and at most every 20 seconds while people visit. */
export const revalidate = 20;

export const metadata: Metadata = pageMeta({
  title: "This week's meetups",
  description: 'Open public meetups in Metro Manila, Cebu City, Phnom Penh, Bangkok, and Chiang Mai. Coffee, walks, movies, and lunch in small groups. Free to join, 18+.',
  path: '/meetups',
});

export default async function MeetupsPage() {
  // Four cities of up to 120 each: the filters run in the browser, so every city's meetups travel with the page.
  const everything = await getBoard(null, 480);
  return (
    <>
      {previewFixturesOn() && <PreviewNotice />}
      <Suspense fallback={<div className="filter-pending"><MeetupsBoardView everything={everything} city={null} slot={null} /></div>}>
        <MeetupsBoard everything={everything} />
      </Suspense>
    </>
  );
}
