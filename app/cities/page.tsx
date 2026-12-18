import type { Metadata } from 'next';
import { CityLoungeCard } from '@/components/board/CityLoungeCard';
import { Accent, SectionHeading, PreviewNotice } from '@/components/site/SectionHeading';
import { getAllCounts } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MARKETS } from '@/lib/markets';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cities',
  description: 'City boards for coffee meetups and small-group hangouts in Cebu City, Manila and Phnom Penh.',
  alternates: { canonical: 'https://meetin.asia/cities' },
};

export default async function CitiesPage() {
  const counts = await getAllCounts();
  return (
    <>
      {previewFixturesOn() && <PreviewNotice />}
      <section className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <SectionHeading
          eyebrow="Launch cities"
          title={<>Pick a city <Accent>board</Accent></>}
          lead="We are starting small on purpose: three cities, public places only, boards that reset every week. More cities open when these boards are busy."
        />
        <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {MARKETS.map((m, i) => (
            <CityLoungeCard key={m.slug} market={m} counts={counts[m.slug]} priority={i === 0} />
          ))}
        </div>
        <div className="mt-12 border-y border-hairline py-6 text-sm leading-relaxed text-ink-soft">
          <span className="font-semibold text-ink">How a week works.</span> Meetups are posted for a day in the next two weeks and a
          time slot (morning, afternoon or evening). They leave the board when the slot ends. Intro Cards stay up for seven days
          from when you post or tap Still around.
        </div>
        {MARKETS.some((m) => m.imageCredit) && (
          <p className="mt-6 text-xs leading-relaxed text-muted">
            City photos from Wikimedia Commons:{' '}
            {MARKETS.filter((m) => m.imageCredit).map((m, i, all) => (
              <span key={m.slug}>
                <a href={m.imageCredit!.source} className="link" rel="noopener noreferrer" target="_blank">{m.name}</a> by{' '}
                {m.imageCredit!.author} (<a href={m.imageCredit!.licenseUrl} className="link" rel="noopener noreferrer" target="_blank">{m.imageCredit!.license}</a>)
                {i < all.length - 1 ? '; ' : '.'}
              </span>
            ))}
          </p>
        )}
      </section>
    </>
  );
}
