import { NextResponse, after } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { notifyAdmins } from '@/lib/adminNotify';
import { boardName } from '@/lib/board/notify';
import { clearAsk } from '@/lib/safety/clearAsk';
import { normalizeText, type PrepublishMode } from '@/lib/safety/prepublish';
import { fail } from '@/lib/server/api';

const DAY_MS = 86_400_000;
const WARNING = 'Asking members for money or sex is not allowed. If it happens again within 30 days, your account is paused for 24 hours.';

function pausedFail(until: number): NextResponse {
  const hours = Math.max(1, Math.ceil((until - Date.now()) / 3_600_000));
  return fail(
    `Your account is paused for ${hours} more ${hours === 1 ? 'hour' : 'hours'} because of a request for money or sex. You can still read the board, manage your meetups and check in. If this is a mistake, email help@meetin.asia.`,
    403,
    { code: 'ACCOUNT_PAUSED' },
  );
}

/** A ready 403 while the member is paused, else null. If the lookup fails, nobody is held back. */
export async function pausedNow(db: SupabaseClient, userId: string): Promise<NextResponse | null> {
  const { data, error } = await db.from('member_checks').select('paused_until').eq('user_id', userId).maybeSingle();
  if (error) console.warn('[pause] lookup failed:', error.message);
  const until = data?.paused_until ? Date.parse(data.paused_until as string) : 0;
  return until > Date.now() ? pausedFail(until) : null;
}

/**
 * The answer to text the filter refused. Ordinary refusals keep their own reason and nothing is stored. A clear ask for
 * money or sex is logged and warned about; the second within 30 days pauses the member for 24 hours and alerts staff.
 * Sending the same text again within a day is a retry, not a second ask.
 */
export async function refuseText(
  db: SupabaseClient,
  userId: string,
  t: { surface: string; raw: unknown; error: string; field: string; mode?: PrepublishMode },
): Promise<NextResponse> {
  const kind = clearAsk(t.raw, t.mode ?? 'public');
  if (!kind) return fail(t.error, 400, { field: t.field });

  const sample = normalizeText(t.raw).slice(0, 120);
  const { data: same } = await db
    .from('moderation_logs')
    .select('id')
    .eq('user_id', userId)
    .eq('action', 'text_blocked_clear')
    .eq('content_sample', sample)
    .gt('created_at', new Date(Date.now() - DAY_MS).toISOString())
    .limit(1);
  if (same?.length) return fail(WARNING, 400, { field: t.field });

  const { data: until, error } = await db.rpc('record_text_flag', { p_user: userId, p_surface: t.surface, p_category: kind, p_terms: [], p_sample: sample, p_clear: true });
  if (error) {
    console.warn('[pause] could not record a clear ask:', error.message);
    return fail(t.error, 400, { field: t.field });
  }
  const end = until ? Date.parse(until as string) : 0;
  if (end <= Date.now()) return fail(WARNING, 400, { field: t.field });
  after(async () =>
    notifyAdmins({
      kind: 'review',
      title: `${await boardName(db, userId)} was paused for 24 hours`,
      description: `Two clear asks for money or sex within 30 days. Latest: "${sample}"`,
      ref: userId,
      actorId: userId,
    }),
  );
  return pausedFail(end);
}
