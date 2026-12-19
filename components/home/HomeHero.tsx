import Image from 'next/image';
import Link from 'next/link';

/**
 * Homepage hero: Camille in the denim jacket, uncropped at the photo's natural ratio (w-full h-auto, explicit size) in a
 * wide 10px frame flush with the page grid, not edge to edge. Photo and h1 render at full opacity at once (fast LCP). One bottom-left #0D1B1E scrim keeps the type legible and her
 * face clear. Plain upright headline, one short line, two actions. Phones (below sm) keep the photo clean: the headline,
 * line and actions follow below it. From sm the headline sits on the photo, and from lg the line and actions join it.
 */
export function HomeHero() {
  return (
    <section className="band-ground pt-4 sm:pt-6">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="relative">
          <div className="relative">
            <Image
              src="/images/camille/hero.webp"
              alt="Camille, our editorial host, smiling at a sidewalk cafe table in a denim jacket"
              width={2000}
              height={1125}
              priority
              sizes="(min-width: 1160px) 1096px, (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
              className="block h-auto w-full rounded-[10px]"
              quality={95}
              draggable={false}
              data-protect-photo
            />
            <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 rounded-[10px] select-none" />
            <div aria-hidden className="pointer-events-none absolute inset-0 z-10 hidden rounded-[10px] bg-gradient-to-tr from-[#0D1B1E]/85 via-[#0D1B1E]/25 to-transparent sm:block" />
          </div>
          <div className="pointer-events-none pt-6 sm:absolute sm:inset-x-0 sm:bottom-0 sm:z-20 sm:p-8 lg:p-12">
            <div className="pointer-events-auto max-w-[560px] space-y-3 lg:space-y-5 xl:max-w-[620px]">
              <p className="text-[13px] font-medium tracking-[0.01em] text-accent-strong sm:text-white/80">
                Metro Manila · Cebu City · Phnom Penh
              </p>
              <h1 className="display text-[32px] font-bold text-ink sm:text-[40px] sm:text-white lg:text-[52px] xl:text-[58px]">
                Post a plan. Grab a seat.
              </h1>
              <div className="hidden space-y-6 lg:block">
                <HeroLine onDark />
                <HeroActions onDark />
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-5 pt-4 sm:pt-5 lg:hidden">
          <HeroLine />
          <HeroActions />
        </div>
      </div>
    </section>
  );
}

function HeroLine({ onDark = false }: { onDark?: boolean }) {
  return (
    <p className={`max-w-[480px] text-[16px] leading-relaxed lg:text-[18px] ${onDark ? 'text-white/90' : 'text-ink-soft'}`}>
      Free public hangouts for anyone living here, new in town, or just visiting. Pick a cafe, park, or movie, and open a few seats.
    </p>
  );
}

/** One pill primary button (no inset ring over the dark photo scrim) and one plain underlined link. */
function HeroActions({ onDark = false }: { onDark?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <Link href="/meetups" className={onDark ? 'btn-on-ink' : 'btn-primary'}>See open plans</Link>
      <Link
        href="/meetups/new"
        className={`inline-flex min-h-[40px] items-center text-[14px] font-semibold underline decoration-[1.5px] underline-offset-[5px] transition-colors active:scale-[0.98] ${onDark ? 'text-white hover:text-tea' : 'text-accent-strong hover:text-ink'}`}
      >
        Post a meetup
      </Link>
    </div>
  );
}
