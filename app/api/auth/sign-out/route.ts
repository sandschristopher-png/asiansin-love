import { cookies } from 'next/headers';
import { json } from '@/lib/server/api';
import { sessionDb } from '@/lib/server/clients';
import { MEMBER_COOKIE, isSessionCookie } from '@/lib/supabase/cookies';

/** Ends the session and clears its cookies, also when the session was already dead. */
export async function POST() {
  const db = await sessionDb();
  await db?.auth.signOut().catch(() => {});
  const jar = await cookies();
  for (const c of jar.getAll()) if (isSessionCookie(c.name) || c.name === MEMBER_COOKIE) jar.delete(c.name);
  return json({ ok: true });
}
