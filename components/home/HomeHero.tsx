import Image from 'next/image';
import Link from 'next/link';

/**
 * Homepage hero: a light two-column split on the page canvas, inside the same 1160px grid as the header and city board.
 * Mobile and tablet: Camille's photo card on top, copy and button below, on the same light surface.
 * Desktop: copy on the left (5 of 12 columns), the uncropped 16:9 photo card on the right (7 of 12). Nothing sits on the photo.
 */
export function HomeHero() {
  return (
    <section className="bg-canvas">
      <div className="mx-auto grid max-w-[1160px] gap-6 px-5 py-6 sm:gap-8 sm:px-8 sm:py-8 lg:grid-cols-12 lg:items-center lg:gap-10 lg:py-12 xl:gap-14">
        <div className="order-last min-w-0 space-y-4 lg:order-none lg:col-span-5 lg:space-y-5">
          <h1 className="display text-[32px] font-bold leading-[1.08] text-ink sm:text-[40px] lg:text-[44px] xl:text-[52px]">
            Post a plan. Pull up a chair.
          </h1>
          <HeroLine />
          <HeroActions />
        </div>

        {/* Photo card: exact 16:9, the same shape as the 2000x1125 file, so nothing is ever cropped */}
        <div className="photo-ring photo-feature relative aspect-[16/9] w-full overflow-hidden lg:col-span-7">
          <Image
            src="/images/camille/hero.webp"
            alt="Camille smiling at an indoor cafe table in a denim jacket"
            fill
            priority
            sizes="(min-width: 1280px) 616px, (min-width: 1160px) 623px, (min-width: 1024px) calc(58.4vw - 54px), (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
            className="object-cover object-center"
            quality={95}
            draggable={false}
            data-protect-photo
          />
          <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />
        </div>
      </div>
    </section>
  );
}

function HeroLine() {
  return (
    <p className="max-w-[46ch] text-pretty lg:max-w-[32ch] text-[15px] leading-relaxed text-muted sm:text-[16px] xl:text-[18px]">
      Public hangouts for locals and travelers. Pick&nbsp;a&nbsp;cafe, park, or movie, and open a few seats.
    </p>
  );
}

function HeroActions() {
  return (
    <div className="flex flex-wrap items-center pt-1">
      <Link href="/meetups" className="btn-primary">
        See open meetups
      </Link>
    </div>
  );
}
