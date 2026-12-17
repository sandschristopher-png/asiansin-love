/**
 * Supabase clients for the Weekly Board, server side only.
 *
 *   publicDb()   anon key, no session: public board reads (public_board / board_counts / spots). RLS + definer functions
 *                decide what anon can see.
 *   sessionDb()  the signed-in member's session (RLS applies): members-only reads.
 *   serviceDb()  service role: the screened write functions (create_hangout_table, send_say_hi, ...) and signed photo
 *                URLs. Never sent to the browser.
 *
 * Each returns null when Supabase is not configured, so pages render their empty states instead of crashing (local
 * preview builds without keys).
 */
import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const anonKey = () => process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const serviceKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export function supabaseConfigured(): boolean {
  return Boolean(url() && anonKey());
}

export function publicDb(): SupabaseClient | null {
  if (!supabaseConfigured()) return null;
  return createSupabaseClient(url(), anonKey(), { auth: { persistSession: false, autoRefreshToken: false } });
}

export function serviceDb(): SupabaseClient | null {
  if (!url() || !serviceKey()) return null;
  return createSupabaseClient(url(), serviceKey(), { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function sessionDb(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured()) return null;
  const cookieStore = await cookies();
  return createServerClient(url(), anonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(toSet) {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component: the proxy refreshes the session cookie instead.
        }
      },
    },
  });
}

export interface SessionUser {
  id: string;
  email: string | null;
}

/** The signed-in member (verified with Supabase Auth), or null. */
export async function currentUser(): Promise<SessionUser | null> {
  const db = await sessionDb();
  if (!db) return null;
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}
