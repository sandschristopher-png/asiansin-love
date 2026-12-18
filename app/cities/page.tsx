import type { Metadata } from 'next';
import { CityLoungeCard } from '@/components/board/CityLoungeCard';
import type { CSSProperties } from 'react';
import { SectionHeading, PreviewNotice, Accent } from '@/components/site/SectionHeading';
import { ScrollReveal } from '@/components/site/ScrollReveal';
import { getAllCounts } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MARKETS } from '@/lib/markets';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cities',
  description: 'City boards for coffee meetups and small-group hangouts in Cebu City, Manila and Phnom Penh.',
  alternates: { canonical: 'https://meetin.asia/cities' },
};

const WEEK = [
  { title: 'Post for the next two weeks', body: 'Meetups are posted for a day in the next two weeks and a time slot: morning, afternoon or evening.' },
  { title: 'Gone when the slot ends', body: 'A meetup leaves the board as soon as its slot is over, so everything you see is still ahead.' },
  { title: 'Intro Cards stay seven days', body: 'Intro Cards stay up for seven days from when you post or tap Still around.' },
];

export default async function CitiesPage() {
  const counts = await getAllCounts();
  return (
    <div className="overflow-x-clip">
      {previewFixturesOn() && <PreviewNotice />}
      <section className="band-alabaster ambient-glow border-b border-hairline">
        <div className="mx-auto max-w-[1200px] px-4 py-14 md:px-6 md:py-20">
          <SectionHeading
            as="h1"
            eyebrow="Launch cities"
            title="Pick a city board"
            accent="city"
            lead="We are starting small on purpose: three cities, public places only, boards that reset every week. More cities open when these boards are busy."
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {MARKETS.map((m, i) => (
              <ScrollReveal key={m.slug} delay={i * 70}>
                <CityLoungeCard market={m} counts={counts[m.slug]} priority={i === 0} />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
      <section className="band-sand border-b border-hairline">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-16 md:px-6 md:py-20">
          <div className="space-y-3">
            <p className="eyebrow">How a week works</p>
            <h2 className="heading-editorial text-[28px] text-ink md:text-[34px]">
              Plans that <Accent>finish</Accent>, boards that reset
            </h2>
          </div>
          <ScrollReveal variant="lines">
            <ol className="index-rows">
              {WEEK.map((r, i) => (
                <li key={r.title} style={{ '--row': i } as CSSProperties}>
                  <span className="index-num">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">{r.title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{r.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
