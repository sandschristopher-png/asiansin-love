/**
 * Supabase clients for the Weekly Board, server side only.
 *
 *   publicDb()   anon key, no session: public board reads (public_board / board_counts). RLS + definer functions
 *                decide what anon can see.
 *   sessionDb()  the signed-in member's session (RLS applies): members-only reads.
 *   serviceDb()  service role: the screened write functions (create_hangout_table, send_say_hi, ...) and signed photo
 *                URLs. Never sent to the browser.
 *
 * Each returns null when Supabase is not configured, so pages render their empty states instead of crashing (local
 * preview builds without keys).
 */
import { cache } from 'react';
import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookieOptions } from '@/lib/supabase/cookies';
import { cookies } from 'next/headers';

const SUPABASE_TIMEOUT_MS = 8000;

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const anonKey = () => process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const serviceKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY || '';

/** Bounded fetch so a stalled upstream socket degrades cleanly instead of hanging a serverless render until 504. */
const timedFetch: typeof fetch = (input, init) => {
  if (init?.signal) return fetch(input, init);
  return fetch(input, { ...init, signal: AbortSignal.timeout(SUPABASE_TIMEOUT_MS) });
};

export function supabaseConfigured(): boolean {
  return Boolean(url() && anonKey());
}

let cachedPublic: { key: string; client: SupabaseClient } | null = null;
let cachedService: { key: string; client: SupabaseClient } | null = null;

export function publicDb(): SupabaseClient | null {
  if (!supabaseConfigured()) return null;
  const k = `${url()}|${anonKey()}`;
  if (!cachedPublic || cachedPublic.key !== k) {
    cachedPublic = {
      key: k,
      client: createSupabaseClient(url(), anonKey(), {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { fetch: timedFetch },
      }),
    };
  }
  return cachedPublic.client;
}

export function serviceDb(): SupabaseClient | null {
  if (!url() || !serviceKey()) return null;
  const k = `${url()}|${serviceKey()}`;
  if (!cachedService || cachedService.key !== k) {
    cachedService = {
      key: k,
      client: createSupabaseClient(url(), serviceKey(), {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { fetch: timedFetch },
      }),
    };
  }
  return cachedService.client;
}

export async function sessionDb(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured()) return null;
  const cookieStore = await cookies();
  return createServerClient(url(), anonKey(), {
    global: { fetch: timedFetch },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(toSet) {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, cookieOptions(name, options)));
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

/**
 * The signed-in member (verified with Supabase Auth), or null.
 * Deduplicated per-request with React.cache(), and short-circuits in 0ms when no sb-* auth cookie is present.
 */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  if (!supabaseConfigured()) return null;
  const cookieStore = await cookies();
  if (!cookieStore.getAll().some((c) => c.name.startsWith('sb-'))) return null;
  const db = await sessionDb();
  if (!db) return null;
  try {
    const { data, error } = await db.auth.getUser();
    if (error || !data.user) return null;
    return { id: data.user.id, email: data.user.email ?? null };
  } catch {
    return null;
  }
});
