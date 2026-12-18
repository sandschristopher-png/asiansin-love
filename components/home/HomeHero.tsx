import Image from 'next/image';
import { Accent } from '@/components/site/SectionHeading';

/**
 * Photo 1 of the homepage's three, in a fixed order: cafe hero, Camille alone in the park, Camille and a friend.
 * Full-bleed cafe photo anchored to the top (no faces clipped), a soft natural bottom scrim, and one large tagline
 * aligned to the page grid. "coffee" is Fraunces italic in a luminous mint. Nothing else sits on the photo: no pills,
 * badges, city names or credits. The photo note (Camille is our editorial host, not a member) lives in the footer band.
 */
export function HomeHero() {
  return (
    <section className="relative isolate h-[72vh] min-h-[460px] max-h-[760px] w-full overflow-hidden rounded-b-[32px] bg-[#1A2422] md:rounded-b-[44px]">
      <Image
        src="/images/camille/hero.webp"
        alt="Camille, our editorial host, smiling with an iced coffee at a sidewalk cafe table"
        fill
        priority
        sizes="100vw"
        className="object-cover object-[72%_0%]"
      />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0">
        <div className="mx-auto max-w-[1120px] px-5 pb-10 sm:px-6 md:pb-16 lg:px-8">
          <h1 className="max-w-[760px] text-[40px] font-bold leading-[1.02] tracking-[-0.03em] text-white sm:text-[56px] md:text-[72px]">
            Meet new friends over{' '}
            <Accent luminous>coffee</Accent>
            <span className="-ml-[0.06em]">.</span>
          </h1>
        </div>
      </div>
    </section>
  );
}
