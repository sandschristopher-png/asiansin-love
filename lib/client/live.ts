import { createClient } from '@supabase/supabase-js';

type Pass = { user: string; token: string; expires: number };
let pass: Pass | null = null;
let asking: Promise<Pass | null> | null = null;

/** Asked again a minute before it runs out; the connection calls this on every heartbeat. */
export async function livePass(): Promise<Pass | null> {
  if (pass && pass.expires * 1000 - Date.now() > 60_000) return pass;
  asking ??= fetch('/api/auth/live', { cache: 'no-store', signal: AbortSignal.timeout(8000) })
    .then(async (r) => (r.ok ? ((await r.json()) as Pass) : null))
    .catch(() => null)
    .then((p) => {
      if (p) pass = p;
      return p;
    })
    .finally(() => {
      asking = null;
    });
  return asking;
}

/** The live connection only. It cannot read or change the sign-in, which page scripts never see. */
export const live = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder-project.supabase.co', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key', {
  accessToken: async () => (await livePass())?.token ?? null,
});
