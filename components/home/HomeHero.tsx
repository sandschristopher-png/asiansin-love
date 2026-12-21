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
        <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/10] lg:h-auto lg:aspect-[16/9] lg:max-h-[820px]">
          <Image
            src="/images/camille/hero.webp"
            alt="Camille, our editorial host, smiling at a sidewalk cafe table in a denim jacket"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[72%_20%] lg:scale-[1.03] lg:object-[center_35%]"
            quality={90}
            draggable={false}
            data-protect-photo
          />
          <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />

          {/* Subtle top edge scrim (desktop only) */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 z-10 hidden h-28 bg-gradient-to-b from-[#0D1B1E]/35 to-transparent lg:block"
          />

          {/* Desktop scrim: wide, soft left-to-right gradient clear of her face */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-3/5 bg-gradient-to-r from-[#0D1B1E]/60 via-[#0D1B1E]/20 to-transparent lg:block"
          />
        </div>

        {/* Text block: sits cleanly BELOW the photo on mobile, overlays LEFT on desktop */}
        <div className="bg-[#0D1B1E] px-5 py-8 sm:px-8 sm:py-10 lg:pointer-events-none lg:absolute lg:inset-y-0 lg:left-0 lg:right-auto lg:flex lg:items-center lg:bg-transparent lg:p-0 lg:pl-12 lg:pt-10 xl:pl-[max(3rem,calc((100vw-1160px)/2))]">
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
    <p className="max-w-[460px] text-[15px] leading-relaxed text-white/90 sm:text-[16px] lg:text-[18px]">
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
