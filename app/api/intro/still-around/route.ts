import { revalidateTag } from 'next/cache';
import { sessionDb } from '@/lib/server/clients';
import { fail, json } from '@/lib/server/api';

/** One tap "Still around": extends the caller's own card to now + 7 days through still_around() (the only path). */
export async function POST() {
  const db = await sessionDb();
  if (!db) return fail('Service unavailable.', 503);
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return fail('Please sign in.', 401);
  const { data, error } = await db.rpc('still_around');
  if (error) return fail('Could not update your card.', 500);
  if (!data) return fail('Post your Intro Card first.', 404);
  revalidateTag('board', { expire: 0 });
  return json({ active_until: data });
}
