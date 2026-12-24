import { serviceDb } from '@/lib/server/clients';

/** Whether a birth year is stored. Only this yes or no may reach a page, never the year itself. */
export async function hasBirthYear(userId: string): Promise<boolean> {
  const db = serviceDb();
  if (!db) return true;
  const { data, error } = await db.from('member_checks').select('birth_year').eq('user_id', userId).maybeSingle();
  // On a failed lookup, do not nag: the database checks again on every post and request.
  return error ? true : Boolean(data?.birth_year);
}
