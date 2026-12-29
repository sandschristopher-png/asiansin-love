import { T } from '@/components/i18n/T';
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo/pageMeta';
import Image from 'next/image';
import { CityLoungeCard } from '@/components/board/CityLoungeCard';
import { ShareBoardButton } from '@/components/board/ShareBoardButton';
import { Reveal } from '@/components/motion/Reveal';
import { SectionHeading, PreviewNotice } from '@/components/site/SectionHeading';
import { getAllCounts } from '@/lib/board/data';
import { previewFixturesOn } from '@/lib/board/previewFixtures';
import { MARKETS } from '@/lib/markets';

/** One saved copy for everyone, remade when the board changes and at most every 20 seconds while people visit. */
export const revalidate = 20;

export const metadata: Metadata = pageMeta({
  title: 'City boards',
  description: 'Pick a city and see what is on. Free public meetups for locals, newcomers, and travelers in Metro Manila, Cebu City, Phnom Penh, and Bangkok.',
  path: '/cities',
});

/** One example from start to finish, matching the photo beside it. */
const WEEK_STEPS = [
  { title: 'Post the class', body: 'Say you want company at yoga. Pick a studio, a day in the next two weeks, and a time slot (morning, afternoon, or evening).' },
  { title: 'Choose who joins', body: 'Members ask for a seat. Read each intro card, then say yes or no. Groups stay small, up to six people.' },
  { title: 'Meet on the mat', body: 'Show up, say hi, and enjoy the class together. The meetup leaves the board when its time slot ends.' },
];

export default async function CitiesPage() {
  const counts = await getAllCounts();
  return (
    <>
      {previewFixturesOn() && <PreviewNotice />}
      <section className="mx-auto max-w-[1160px] px-5 sm:px-8 py-12 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            as="h1"
            title="Pick a city board"
            lead="We are starting small on purpose: four cities, public places only, and meetups up to two weeks ahead. More cities open as these boards fill up."
          />
          <div className="mb-8 md:mb-10">
            <ShareBoardButton city={null} cityName={null} pathOverride="/cities" label="Share cities" />
          </div>
        </div>
        <div className="grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {MARKETS.map((m, i) => (
            <Reveal key={m.slug} variant="media" delay={i * 0.07}>
              <CityLoungeCard market={m} counts={counts[m.slug]} priority={i === 0} />
            </Reveal>
          ))}
        </div>
        {/* Open on the page: a heading, one yoga class followed through three steps, and the intro card line, beside the uncropped 4:3 yoga photo. Mirrors lib/board/expiry.ts. */}
        <div className="mt-12 grid items-center gap-10 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16">
          <Reveal className="max-w-[600px] space-y-3">
            <h2 className="text-[22px] font-bold leading-[1.15] tracking-[-0.025em] text-ink"><T>How a week works</T></h2>
            <ol className="space-y-4 pb-2 pt-1">
              {WEEK_STEPS.map((s) => (
                <li key={s.title} className="space-y-1">
                  <h3 className="text-[16px] font-semibold leading-snug text-ink"><T>{s.title}</T></h3>
                  <p className="text-[15px] leading-[1.6] text-ink-soft"><T>{s.body}</T></p>
                </li>
              ))}
            </ol>
            <p className="text-[15px] leading-[1.6] text-ink-soft">
              <T>Your intro card is the short profile other members see: your name, district, languages, and a line about you. It
              stays up for seven days. Tap Still around on My board to keep it up for seven more.</T>
            </p>
          </Reveal>
          <Reveal variant="media" delay={0.08} className="photo-ring photo-soft soft-hero relative w-full max-w-[460px] overflow-hidden rounded-[12px] lg:justify-self-end">
            <Image
              src="/images/hero/yoga-class.webp"
              alt="Camille, our editorial host, smiling on her yoga mat in a mirrored studio, with other people on their mats across the room"
              width={2000}
              height={1500}
              sizes="(min-width: 500px) 460px, 92vw"
              className="block h-auto w-full"
              quality={80}
              draggable={false}
              data-protect-photo
            />
            <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />
          </Reveal>
        </div>
        {MARKETS.some((m) => m.imageCredit) && (
          <p id="photo-credits" lang="en" className="mt-6 scroll-mt-24 text-xs leading-relaxed text-muted">
            City photos from Wikimedia Commons:{' '}
            {MARKETS.filter((m) => m.imageCredit).map((m, i, all) => (
              <span key={m.slug}>
                <a href={m.imageCredit!.source} className="link" rel="noopener noreferrer" target="_blank">{m.name}</a> by{' '}
                {m.imageCredit!.author} (<a href={m.imageCredit!.licenseUrl} className="link" rel="noopener noreferrer" target="_blank">{m.imageCredit!.license}</a>)
                {i < all.length - 1 ? '; ' : '.'}
              </span>
            ))}{' '}
            Photos are cropped and resized. Share preview images also add the city name and our name.
          </p>
        )}
      </section>
    </>
  );
}
