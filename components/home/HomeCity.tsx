'use client';

import { T } from '@/components/i18n/T';
import Link from 'next/link';
import { AnimatePresence, m } from 'framer-motion';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_HERO_CITY, HERO_CITIES, type HeroCityKey } from '@/lib/cityHero';
import { EASE } from '@/components/motion/MotionProvider';
import { ShareBoardButton } from '@/components/board/ShareBoardButton';
import { MeetupCard } from '@/components/board/MeetupCard';
import { EmptySearchPanel } from '@/components/board/EmptyBoard';
import type { BoardTable } from '@/lib/board/types';
import { MEETUP_LIST } from '@/lib/board/grid';
import { searchMeetups } from '@/lib/board/search';
import { useMeetupQuery } from '@/lib/client/meetupSearch';
import { BoardSearchRow } from '@/components/board/BoardSearchRow';
import { BOARD_ID } from '@/components/site/SearchBox';

const Ctx = createContext<{ city: HeroCityKey; setCity: (c: HeroCityKey) => void }>({ city: DEFAULT_HERO_CITY, setCity: () => {} });

/** The homepage's one active city: the city tabs set it, the board heading and listings read it. */
export function HomeCityProvider({ children }: { children: ReactNode }) {
  const [city, setCity] = useState<HeroCityKey>(DEFAULT_HERO_CITY);
  const value = useMemo(() => ({ city, setCity }), [city]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useHomeCity = () => useContext(Ctx);

/**
 * The homepage board for the active city: one heading, the one Post button (hidden when the city is empty, where the
 * empty state carries its own), then that city's rows and a link to its full board. Every city's panel is rendered on
 * the server; switching tabs swaps the panel at once and fades the new one in (opacity and a 6px rise, 160ms). An empty city
 * shows its honest empty state beside an open snapshot of the city, with no orphan link underneath. A search looks through
 * all of the city's meetups, not only the short list shown here.
 */
export function HomeCityBoard({ panels, meetups, emptyCities = [] }: { panels: Record<HeroCityKey, ReactNode>; meetups: Record<HeroCityKey, BoardTable[]>; emptyCities?: readonly HeroCityKey[] }) {
  const { city } = useHomeCity();
  const query = useMeetupQuery();
  const searching = query.trim() !== '';
  const found = searching ? searchMeetups(meetups[city], query) : [];
  // An empty city shows its own "Post the first meetup" button, so the header button steps aside: one Post per view.
  const empty = emptyCities.includes(city);
  const label = HERO_CITIES.find((c) => c.key === city)?.label ?? 'Metro Manila';
  return (
    <div id={BOARD_ID} className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="display text-[30px] font-bold text-ink md:text-[38px]" aria-live="polite">
          <T tr={{ city: label }}>{'Open meetups in {city}'}</T>
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          {!empty && <Link href="/meetups/new" className="btn-primary"><T>Post a meetup</T></Link>}
          <ShareBoardButton city={city} cityName={label} label="Share board" />
        </div>
      </div>
      <BoardSearchRow />
      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={city}
          id={`city-panel-${city}`}
          role="tabpanel"
          aria-labelledby={`city-tab-${city}`}
          className="pt-4"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 0, transition: { duration: 0 } }}
          transition={{ duration: 0.16, ease: EASE }}
        >
          {!searching ? (
            panels[city]
          ) : found.length === 0 ? (
            <EmptySearchPanel query={query} />
          ) : (
            <ul className={MEETUP_LIST}>
              {found.map((t) => (
                <MeetupCard key={t.id} meetup={t} showCity={false} />
              ))}
            </ul>
          )}
          {!empty && (
            <div className="mt-6">
              <Link href={`/cities/${city}`} className="link-quiet inline-flex min-h-[44px] items-center text-sm"><T tr={{ city: label }}>{'All meetups in {city} this week'}</T></Link>
            </div>
          )}
        </m.div>
      </AnimatePresence>
    </div>
  );
}
