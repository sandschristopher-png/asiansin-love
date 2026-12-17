import { serviceDb } from '@/lib/server/clients';

/** Server-side Local Pass check (has_local_pass() is callable by the service role only). False on any error. */
export async function memberHasLocalPass(userId: string): Promise<boolean> {
  const db = serviceDb();
  if (!db) return false;
  const { data, error } = await db.rpc('has_local_pass', { p_user: userId });
  return !error && data === true;
}
