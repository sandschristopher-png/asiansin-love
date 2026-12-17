import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser, serviceDb } from '@/lib/server/clients';
import { getMyCard, getSpots } from '@/lib/board/data';
import { bookableDates } from '@/lib/board/expiry';
import { memberHasLocalPass } from '@/lib/server/localPass';
import { CITY_SLUGS, cityName, type CitySlug } from '@/lib/markets';
import { OpenTableForm } from './OpenTableForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Open a table', robots: { index: false } };

export default async function NewTablePage() {
  const user = await currentUser();
  if (!user) redirect('/join?returnTo=%2Ftables%2Fnew');
  const card = await getMyCard(user.id);

  if (!card) {
    return (
      <Shell>
        <div className="surface space-y-3 p-6">
          <h2 className="text-lg font-semibold">Post your Intro Card first</h2>
          <p className="text-sm leading-relaxed text-ink-soft">
            Guests see the host&apos;s first name, district and a short intro before asking for a seat. It takes a minute.
          </p>
          <Link href="/me#card" className="btn-primary">Write my Intro Card</Link>
        </div>
      </Shell>
    );
  }

  const localPass = await memberHasLocalPass(user.id);
  const cities: CitySlug[] = localPass ? [...CITY_SLUGS] : [card.city];
  const db = serviceDb();
  const { count } = db
    ? await db.from('hangout_tables').select('id', { count: 'exact', head: true }).eq('host_id', user.id).in('status', ['open', 'full']).gt('ends_at', new Date().toISOString())
    : { count: 0 };
  const limit = localPass ? 3 : 1;
  const spots = (await getSpots(null)).filter((s) => cities.includes(s.city));
  const now = new Date();
  const dates = Object.fromEntries(cities.map((c) => [c, bookableDates(c, now)]));

  return (
    <Shell>
      {(count ?? 0) >= limit ? (
        <div className="surface space-y-3 p-6">
          <h2 className="text-lg font-semibold">You already host {limit === 1 ? 'an open table' : `${limit} open tables`}</h2>
          <p className="text-sm leading-relaxed text-ink-soft">
            {localPass
              ? 'Local Pass hosts can run up to 3 open tables at once.'
              : 'Free members host one open table at a time. It leaves the board when its slot ends, or you can cancel it from My board.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/me#tables" className="btn-primary">My tables</Link>
            {!localPass && <Link href="/plus" className="btn-secondary">About Local Pass</Link>}
          </div>
        </div>
      ) : (
        <>
          <p className="mb-6 text-sm text-ink-soft">
            Posting in <span className="font-semibold text-ink">{cities.length > 1 ? 'any of the three cities' : cityName(card.city)}</span>. Your table
            shows your first name ({card.display_name.split(/\s+/)[0]}) and your Met IRL count.
          </p>
          <OpenTableForm cities={cities} homeCity={card.city} spots={spots} dates={dates} />
        </>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[720px] px-4 py-10 md:px-6 md:py-14">
      <p className="mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-strong">Host</p>
      <h1 className="mb-6 mt-2 text-[32px] font-bold tracking-[-0.02em]">Open a table</h1>
      {children}
    </div>
  );
}
