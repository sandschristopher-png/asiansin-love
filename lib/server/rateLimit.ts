import type { SupabaseClient } from '@supabase/supabase-js';
import { fail } from '@/lib/server/api';

/** Most tries per member in a rolling window start: action -> [tries, seconds]. Well above what a person does by hand. */
const LIMITS = {
  post_meetup: [10, 86_400],
  seat: [30, 3_600],
  intro_photo: [20, 86_400],
  report: [20, 86_400],
} as const;

/**
 * A ready 429 when the member is over the limit, else null. Counted in the database (20261224_09_audit_hardening.sql), so
 * every server instance shares one count. Until that file has run, or if the count fails, nobody is held back.
 */
export async function overLimit(db: SupabaseClient, userId: string, action: keyof typeof LIMITS) {
  const [max, seconds] = LIMITS[action];
  const { data, error } = await db.rpc('hit_rate_limit', { p_user: userId, p_action: action, p_max: max, p_seconds: seconds });
  // PGRST202: the function is not there yet.
  if (error && error.code !== 'PGRST202') console.warn('[rate limit] check failed:', error.message);
  return !error && data === false ? fail('That is a lot in a short time. Please try again later.', 429, { code: 'RATE_LIMITED' }) : null;
}
