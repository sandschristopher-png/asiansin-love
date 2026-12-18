import Image from 'next/image';
import Link from 'next/link';
import { Accent, Eyebrow } from '@/components/site/SectionHeading';

/**
 * Homepage hero: Camille in the denim jacket with an iced coffee, full width and uncropped (w-full h-auto, explicit size)
 * in an 8px frame, with one bottom-left ink scrim so her face stays bright. Text is anchored bottom-left with no boxes.
 *   lg and up: eyebrow, headline, the locked-height THIS WEEK ticker and the two CTAs, all over the scrim.
 *   Below lg: only the eyebrow and headline sit on the photo; the ticker and CTAs follow directly below it.
 */
export function HomeHero({ ticker }: { ticker: readonly string[] }) {
  return (
    <section className="band-ground pt-4 sm:pt-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative">
          <Image
            src="/images/camille/hero.webp"
            alt="Camille, our editorial host, smiling with an iced coffee at a sidewalk cafe table"
            width={2000}
            height={1125}
            priority
            sizes="(min-width: 1280px) 1216px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
            className="block h-auto w-full rounded-[8px]"
          />
          <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[8px] bg-gradient-to-tr from-[#0D1B1E]/80 via-[#0D1B1E]/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-8 lg:p-12">
            <div className="max-w-[520px] space-y-2 sm:space-y-3 lg:space-y-5 xl:max-w-[600px]">
              <Eyebrow onDark>Cebu City · Manila · Phnom Penh</Eyebrow>
              <h1 className="display text-[24px] font-semibold text-white sm:text-[38px] lg:text-[48px] xl:text-[60px]">
                Meet new friends over <Accent onDark>coffee</Accent>.
                <span className="mt-1 block text-[0.62em] font-medium tracking-[-0.02em] text-white/90">Boards reset every week.</span>
              </h1>
              <div className="hidden lg:block">
                <HeroTicker items={ticker} onDark />
                <HeroActions onDark />
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-3 pt-2 lg:hidden">
          <HeroTicker items={ticker} />
          <HeroActions />
        </div>
      </div>
    </section>
  );
}

/** THIS WEEK: plain tracked text in a locked 56px line so nothing shifts when the counts change. No status dot. */
function HeroTicker({ items, onDark = false }: { items: readonly string[]; onDark?: boolean }) {
  return (
    <p className={`meta flex min-h-[56px] flex-wrap items-center gap-x-3 gap-y-1 ${onDark ? 'text-wash' : 'text-ink-soft'}`}>
      <span className={onDark ? '' : 'text-steel'}>This week</span>
      {items.map((t) => (
        <span key={t} className="flex items-center gap-x-3">
          <span aria-hidden>·</span>
          <span className="num">{t}</span>
        </span>
      ))}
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
        className={`text-sm font-semibold underline decoration-1 underline-offset-4 transition-colors ${onDark ? 'text-white hover:text-tea' : 'text-accent-strong hover:text-ink'}`}
      >
        + Post a meetup
      </Link>
    </div>
  );
}
