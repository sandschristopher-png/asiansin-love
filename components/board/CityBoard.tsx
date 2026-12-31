'use client';

import { useT } from '@/lib/i18n/siteClient';
import { useSearchParams } from 'next/navigation';
import { MeetupCard } from '@/components/board/MeetupCard';
import { EmptyBoardPanel, EmptySearchPanel } from '@/components/board/EmptyBoard';
import { UnderlineTabs } from '@/components/site/UnderlineTabs';
import type { BoardTable } from '@/lib/board/types';
import { MEETUP_LIST } from '@/lib/board/grid';
import { searchMeetups } from '@/lib/board/search';
import { useMeetupQuery } from '@/lib/client/meetupSearch';
import { BoardSearchRow } from '@/components/board/BoardSearchRow';
import { BOARD_ID } from '@/components/site/SearchBox';
import { TIME_SLOTS, isTimeSlot, type CitySlug, type TimeSlot } from '@/lib/markets';

type Props = { city: CitySlug; cityName: string; ideas?: string; meetups: BoardTable[] };

/** A city's meetups with the time-of-day tabs. The whole board is already on the page, so a tab filters it at once. */
export function CityBoardView({ city, cityName, ideas, meetups, slot }: Props & { slot: TimeSlot | null }) {
  const query = useMeetupQuery();
  const t = useT();
  const shown = searchMeetups(slot ? meetups.filter((m) => m.time_slot === slot) : meetups, query);
  const href = (s: string | null) => `/cities/${city}${s ? `?slot=${s}` : ''}`;
  return (
    <>
      <UnderlineTabs
        className="mt-5"
        ariaLabel={t('Time of day')}
        inPage
        active={slot ?? 'any'}
        items={[{ key: 'any', label: t('Any time'), href: href(null) }, ...TIME_SLOTS.map((s) => ({ key: s.key, label: t(s.label), href: href(s.key) }))]}
      />

      <BoardSearchRow />
      <div id={BOARD_ID} className="scroll-mt-32 pt-6">
        {query.trim() && shown.length === 0 ? (
          <EmptySearchPanel query={query} />
        ) : shown.length === 0 ? (
          <EmptyBoardPanel key={slot ?? 'any'} citySlug={city} cityName={cityName} ideas={ideas} clearHref={meetups.length > 0 ? href(null) : null} />
        ) : (
          <ul key={slot ?? 'any'} className={MEETUP_LIST}>
            {shown.map((m) => (
              <MeetupCard key={m.id} meetup={m} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

export function CityBoard(props: Props) {
  const slot = useSearchParams()?.get('slot') ?? undefined;
  return <CityBoardView {...props} slot={isTimeSlot(slot) ? slot : null} />;
}
