'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { MeetupCard } from '@/components/board/MeetupCard';
import { EmptyBoardPanel, EmptySearchPanel } from '@/components/board/EmptyBoard';
import { PlanSelect } from '@/components/board/PlanSelect';
import { ShareBoardButton } from '@/components/board/ShareBoardButton';
import { UnderlineTabs } from '@/components/site/UnderlineTabs';
import type { BoardTable } from '@/lib/board/types';
import { MEETUP_LIST } from '@/lib/board/grid';
import { searchMeetups } from '@/lib/board/search';
import { useMeetupQuery } from '@/lib/client/meetupSearch';
import { BoardSearchRow } from '@/components/board/BoardSearchRow';
import { BOARD_ID } from '@/components/site/SearchBox';
import { plural } from '@/lib/board/format';
import { MARKETS, TIME_SLOTS, isCitySlug, isTimeSlot, type CitySlug, type TimeSlot } from '@/lib/markets';

/** Every city's meetups with the city tabs and the Time filter. All of them are already on the page, so a filter is instant. */
export function MeetupsBoardView({ everything, city, slot }: { everything: BoardTable[]; city: CitySlug | null; slot: TimeSlot | null }) {
  const all = city ? everything.filter((m) => m.city === city) : everything;
  const query = useMeetupQuery();
  const t = useT();
  const inSlot = slot ? all.filter((m) => m.time_slot === slot) : all;
  const meetups = searchMeetups(inSlot, query);
  const href = (c: string | null, sl: string | null) => {
    const q = new URLSearchParams();
    if (c) q.set('city', c);
    if (sl) q.set('slot', sl);
    const s = q.toString();
    return `/meetups${s ? `?${s}` : ''}`;
  };
  const cityLabel = city ? MARKETS.find((m) => m.slug === city)?.name : null;

  return (
    <section id={BOARD_ID} className="mx-auto scroll-mt-16 max-w-[1160px] px-5 py-12 sm:px-8 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="display text-[30px] font-bold text-ink md:text-[40px]">
            {cityLabel ? t('Open meetups in {city}', { city: t(cityLabel) }) : t('Open meetups')}
          </h1>
          <p className="num text-[14px] text-muted">
            {t(all.length > 0 ? `${plural(all.length, 'meetup', 'meetups')} with open seats.` : 'Meetups can be posted up to two weeks ahead.')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {/* An empty board shows its own "Post the first meetup", so this one steps aside: one Post button per view. */}
          {all.length > 0 && <Link href="/meetups/new" className="btn-primary"><T>Post a meetup</T></Link>}
          <ShareBoardButton city={city} cityName={cityLabel ?? null} label="Share board" />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <UnderlineTabs
          className="min-w-0"
          ariaLabel={t('City')}
          inPage
          active={city ?? 'all'}
          items={[{ key: 'all', label: t('All cities'), href: href(null, slot) }, ...MARKETS.map((m) => ({ key: m.slug, label: t(m.name), href: href(m.slug, slot) }))]}
        />
        <PlanSelect
          label={t('Time')}
          value={slot ?? 'any'}
          options={[{ value: 'any', label: t('Any time'), href: href(city, null) }, ...TIME_SLOTS.map((s) => ({ value: s.key, label: t(s.label), href: href(city, s.key) }))]}
        />
      </div>

      <BoardSearchRow />
      <div key={`${city ?? 'all'}-${slot ?? 'any'}`} className="motion-fade pt-6">
        {query.trim() && meetups.length === 0 ? (
          <EmptySearchPanel query={query} />
        ) : meetups.length === 0 ? (
          <EmptyBoardPanel citySlug={city} cityName={cityLabel ?? null} clearHref={all.length > 0 ? href(city, null) : null} />
        ) : (
          <ul className={MEETUP_LIST}>
            {meetups.map((m) => (
              <MeetupCard key={m.id} meetup={m} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function MeetupsBoard({ everything }: { everything: BoardTable[] }) {
  const q = useSearchParams();
  const city = q?.get('city') ?? undefined;
  const slot = q?.get('slot') ?? undefined;
  return <MeetupsBoardView everything={everything} city={isCitySlug(city) ? city : null} slot={isTimeSlot(slot) ? slot : null} />;
}
