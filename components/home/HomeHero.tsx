import Image from 'next/image';
import Link from 'next/link';

/**
 * Homepage hero: Camille in the denim jacket, full bleed (w-full, no padding, margins, or radius).
 * Mobile: clean stacked framing so Camille's face is never cropped or covered by text.
 * Desktop: full-bleed 16:9 editorial hero with overlaid text on the left.
 */
export function HomeHero() {
  return (
    <section className="relative w-full overflow-hidden">
      <div className="relative w-full">
        {/* Photo container */}
        <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/10] lg:h-auto lg:aspect-[16/9] lg:max-h-[820px] lg:bg-[#0D1B1E]">
          {/* Desktop: right-anchored 16:9 frame, 1458px wide at the 820px cap, so the whole photo always shows */}
          <div className="absolute inset-0 lg:left-auto lg:right-0 lg:w-full lg:max-w-[1458px]">
            <Image
              src="/images/camille/hero.webp"
              alt="Camille, our editorial host, smiling at an indoor cafe table in a denim jacket"
              fill
              priority
              sizes="100vw"
              className="object-cover object-[72%_20%] lg:object-center"
              quality={90}
              draggable={false}
              data-protect-photo
            />
            {/* Wide desktop: the left edge melts into the ink band. Zero width until the band appears at 1458px. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 hidden w-[clamp(0px,calc((100vw-1458px)*1.25),560px)] bg-gradient-to-r from-[#0D1B1E] via-[#0D1B1E]/60 via-45% to-transparent lg:block"
            />
          </div>
          <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />

          {/* Subtle top edge scrim (desktop only) */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 z-10 hidden h-28 bg-gradient-to-b from-[#0D1B1E]/35 to-transparent lg:block"
          />

          {/* Desktop scrim: wide, soft left-to-right gradient clear of her face */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-2/3 bg-gradient-to-r from-[#0D1B1E]/80 via-[#0D1B1E]/65 via-70% to-transparent lg:block xl:w-3/5"
          />
        </div>

        {/* Text block: sits cleanly BELOW the photo on mobile, overlays LEFT on desktop */}
        <div className="bg-[#0D1B1E] px-5 py-8 sm:px-8 sm:py-10 lg:pointer-events-none lg:absolute lg:inset-y-0 lg:left-0 lg:right-auto lg:z-20 lg:flex lg:items-center lg:bg-transparent lg:p-0 lg:pl-12 lg:pt-10 xl:pl-[max(3rem,calc((100vw-1160px)/2))]">
          <div className="pointer-events-auto max-w-[560px] space-y-4 lg:space-y-5 xl:max-w-[620px]">
            <h1 className="display text-[32px] font-bold leading-[1.08] tracking-[-0.02em] text-white sm:text-[42px] lg:text-[56px] xl:text-[62px]">
              Post a plan. Pull up a chair.
            </h1>
            <HeroLine />
            <HeroActions />
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroLine() {
  return (
    <p className="max-w-[460px] text-[15px] leading-relaxed text-white/90 sm:text-[16px] lg:max-w-[440px] lg:text-[18px]">
      Public hangouts for locals, expats, and travelers. Pick a cafe, park, or movie, and open a few seats.
    </p>
  );
}

function HeroActions() {
  return (
    <div className="flex flex-wrap items-center pt-1">
      <Link href="/meetups" className="btn-on-ink">
        See open plans
      </Link>
    </div>
  );
}
