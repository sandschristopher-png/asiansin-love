import type { Metadata } from 'next';
import { CityLoungeCard } from '@/components/board/CityLoungeCard';
import { Reveal } from '@/components/motion/Reveal';
import { SectionHeading, PreviewNotice } from '@/components/site/SectionHeading';
import { getAllCounts } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MARKETS } from '@/lib/markets';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cities',
  description: 'City boards for coffee meetups and small-group hangouts in Manila, Cebu City, and Phnom Penh.',
  alternates: { canonical: 'https://meetin.asia/cities' },
};

export default async function CitiesPage() {
  const counts = await getAllCounts();
  return (
    <>
      {previewFixturesOn() && <PreviewNotice />}
      <section className="mx-auto max-w-[1160px] px-5 sm:px-8 py-12 md:py-16">
        <SectionHeading
          title="Pick a city board"
          lead="We are starting small on purpose: three cities, public places only, and plans up to two weeks ahead. More cities open as these boards fill up."
        />
        <div className="grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {MARKETS.map((m, i) => (
            <Reveal key={m.slug} variant="media" delay={i * 0.07}>
              <CityLoungeCard market={m} counts={counts[m.slug]} priority={i === 0} />
            </Reveal>
          ))}
        </div>
        {/* Open on the page: a heading and two plain paragraphs, no box. Mirrors lib/board/expiry.ts. */}
        <Reveal className="mt-12 max-w-[680px] space-y-3">
          <h2 className="text-[22px] font-bold leading-[1.15] tracking-[-0.025em] text-ink">How a week works</h2>
          <p className="text-[15px] leading-[1.6] text-ink-soft">
            Meetups are posted for a day in the next two weeks and a time slot (morning, afternoon, or evening). Each one
            leaves the board when its time slot ends.
          </p>
          <p className="text-[15px] leading-[1.6] text-ink-soft">
            Your Intro Card is the short profile other members see: your name, district, languages, and a line about you. It
            stays up for seven days. Tap Still around on My board to keep it up for seven more.
          </p>
        </Reveal>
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
