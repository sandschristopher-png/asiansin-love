import Image from 'next/image';
import Link from 'next/link';

/**
 * Homepage hero: Camille in the denim jacket, uncropped at the photo's natural ratio (w-full h-auto, explicit size) in an
 * 8px frame inside the page container, not edge to edge. One bottom-left #0D1B1E scrim keeps the type legible and her
 * face clear. Plain upright headline, one short line, two actions. Phones (below sm) keep the photo clean: the headline,
 * line and actions follow below it. From sm the headline sits on the photo, and from lg the line and actions join it.
 */
export function HomeHero() {
  return (
    <section className="band-ground pt-4 sm:pt-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative">
          <Image
            src="/images/camille/hero.webp"
            alt="Camille, our editorial host, smiling at a sidewalk cafe table in a denim jacket"
            width={2000}
            height={1125}
            priority
            sizes="(min-width: 1280px) 1216px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
            className="block h-auto w-full rounded-[8px]"
          />
          <div aria-hidden className="pointer-events-none absolute inset-0 hidden rounded-[8px] bg-gradient-to-tr from-[#0D1B1E]/85 via-[#0D1B1E]/25 to-transparent sm:block" />
          <div className="pt-6 sm:absolute sm:inset-x-0 sm:bottom-0 sm:p-8 lg:p-12">
            <div className="max-w-[560px] space-y-4 lg:space-y-6 xl:max-w-[620px]">
              <h1 className="display text-[32px] font-semibold text-ink sm:text-[40px] sm:text-white lg:text-[52px] xl:text-[60px]">
                Meet people in person this week.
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
    <p className={`max-w-[460px] text-[16px] leading-relaxed lg:text-[18px] ${onDark ? 'text-white/90' : 'text-ink-soft'}`}>
      Small plans in public places, posted by people in your city. One board each week.
    </p>
  );
}

/** One solid squared primary button and one plain underlined link. */
function HeroActions({ onDark = false }: { onDark?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <Link href="/meetups" className="btn-primary">See this week&apos;s board</Link>
      <Link
        href="/meetups/new"
        className={`inline-flex min-h-[44px] items-center text-sm font-semibold underline decoration-1 underline-offset-4 transition-colors ${onDark ? 'text-white hover:text-tea' : 'text-accent-strong hover:text-ink'}`}
      >
        + Post a meetup
      </Link>
    </div>
  );
}
