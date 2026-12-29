import Image from 'next/image';
import { T } from '@/components/i18n/T';
import Link from 'next/link';

/**
 * Homepage hero: a light two-column split on the page canvas, inside the same 1160px grid as the header and city board.
 * Mobile and tablet: Camille's photo card on top, copy and button below, on the same light surface.
 * Desktop: copy on the left (5 of 12 columns), the photo card on the right (7 of 12) at 4:3, about 460px tall, so it is the
 * largest photo on the page. Nothing sits on the photo.
 */
export function HomeHero() {
  return (
    <section className="bg-canvas">
      <div className="mx-auto grid max-w-[1160px] gap-6 px-5 py-6 sm:gap-8 sm:px-8 sm:py-8 lg:grid-cols-12 lg:items-center lg:gap-10 lg:py-8 xl:gap-14">
        <div className="order-last min-w-0 space-y-4 lg:order-none lg:col-span-5 lg:space-y-5">
          <h1 className="display text-[32px] font-bold leading-[1.08] text-ink sm:text-[40px] lg:text-[44px] xl:text-[52px]">
            <T>Post a meetup. Pull up a chair.</T>
          </h1>
          <HeroLine />
          <HeroActions />
        </div>

        {/* Photo card: exact 16:9 up to lg, the shape of the 2000x1125 file. 4:3 from lg, trimming both sides so she and the empty chair stay in;
            sizes there is the width of the whole scaled photo (4/3 of the card), so the crop stays sharp. */}
        <div className="photo-ring photo-feature photo-soft soft-hero relative aspect-[16/9] w-full overflow-hidden lg:col-span-7 lg:aspect-[4/3]">
          <Image
            src="/images/camille/hero-cafe-wood-leg.webp"
            alt="Camille smiling at a small round cafe table with an iced latte and an empty chair across from her"
            fill
            priority
            sizes="(min-width: 1160px) 830px, (min-width: 1024px) calc(77.8vw - 72px), (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
            className="object-cover object-[76%_50%]"
            quality={80}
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
      <T>Small public meetups, whether you grew up here, just moved, or are passing through. Grab a coffee, join a table for dinner, or see a movie.
      For making friends, not dating.</T>
    </p>
  );
}

function HeroActions() {
  return (
    <div className="flex flex-wrap items-center pt-1">
      <Link href="/meetups" className="btn-primary">
        <T>See open meetups</T>
      </Link>
    </div>
  );
}
