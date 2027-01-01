import { T } from '@/components/i18n/T';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser, serviceDb } from '@/lib/server/clients';
import { getMyCard } from '@/lib/board/data';
import { bookableDates } from '@/lib/board/expiry';
import { memberHasLocalPass } from '@/lib/server/localPass';
import { CITY_SLUGS, cityName, type CitySlug } from '@/lib/markets';
import { PostMeetupForm } from './PostMeetupForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Post a meetup', robots: { index: false } };

export default async function NewMeetupPage() {
  const user = await currentUser();
  if (!user) redirect('/join?returnTo=%2Fmeetups%2Fnew');
  const card = await getMyCard(user.id);

  if (!card) {
    return (
      <Shell>
        <div className="surface space-y-3 p-6">
          <h2 className="text-lg font-semibold"><T>Post your intro card first</T></h2>
          <p className="text-sm leading-relaxed text-ink-soft">
            <T>Guests see the host&apos;s first name, district and a short intro before asking for a seat. It takes a minute.</T>
          </p>
          <Link href="/me#card" className="btn-primary"><T>Write my intro card</T></Link>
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
  const now = new Date();
  const dates = Object.fromEntries(cities.map((c) => [c, bookableDates(c, now)]));

  return (
    <Shell>
      {(count ?? 0) >= limit ? (
        <div className="surface space-y-3 p-6">
          <h2 className="text-lg font-semibold"><T>{limit === 1 ? 'You already host an open meetup' : 'You already host 3 open meetups'}</T></h2>
          <p className="text-sm leading-relaxed text-ink-soft">
            <T>{localPass
              ? 'Local Pass hosts can run up to 3 open meetups at once.'
              : 'Members host one open meetup at a time. It leaves the board when its slot ends, or you can cancel it from My board.'}</T>
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/me#meetups" className="btn-primary"><T>My meetups</T></Link>
          </div>
        </div>
      ) : (
        <>
          <PostMeetupForm
            cities={cities}
            homeCity={card.city}
            dates={dates}
            localPass={localPass}
            intro={
              <p className="text-sm text-ink-soft">
                <T
                  tr={{ city: cities.length > 1 ? 'any of the five cities' : cityName(card.city) }}
                  vars={{ name: card.display_name.split(/\s+/)[0] }}
                  slots={{ b: { className: 'font-semibold text-ink' } }}
                >
                  {'Posting in <b>{city}</b>. Your meetup card shows your first name ({name}) and the public place.'}
                </T>
              </p>
            }
          />
        </>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[720px] px-4 py-10 md:px-6 md:py-14">
      <h1 className="mb-6 text-[32px] font-semibold tracking-[-0.02em]"><T>Post a meetup</T></h1>
      {children}
    </div>
  );
}
