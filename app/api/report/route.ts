import { revalidateTag } from 'next/cache';
import { NextResponse, after } from 'next/server';
import { dbError, fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { overLimit } from '@/lib/server/rateLimit';
import { notifyAdmins } from '@/lib/adminNotify';

const KINDS = ['intro_card', 'table', 'pass_note', 'member'] as const;
const REASONS = ['scam_or_money', 'off_platform_push', 'harassment', 'fake_or_impersonation', 'underage', 'no_show_or_unsafe', 'other'] as const;

/**
 * Report an Intro Card, table, pass note or member. Two different reporters hide the item until staff review it.
 * Optionally blocks the member for good (never shown again, both ways).
 */
export async function POST(req: Request) {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const limited = await overLimit(db, user.id, 'report');
  if (limited) return limited;
  const b = await readJson<{ kind?: unknown; target?: unknown; reason?: unknown; details?: unknown; block?: unknown }>(req);
  if (!b) return fail('Invalid request.');
  if (!KINDS.includes(b.kind as (typeof KINDS)[number])) return fail('Invalid report.');
  if (!isUuid(b.target)) return fail('Invalid report.');
  if (!REASONS.includes(b.reason as (typeof REASONS)[number])) return fail('Pick a reason.');
  // Details go to staff only: trimmed and capped, not screened for contacts (reporters may need to quote a scam).
  const details = typeof b.details === 'string' ? b.details.replace(/\s+/g, ' ').trim().slice(0, 300) : '';

  const { data, error } = await db.rpc('report_content', {
    p_reporter: user.id,
    p_kind: b.kind,
    p_target: b.target,
    p_reason: b.reason,
    p_details: details || null,
    p_block: b.block === true,
  });
  if (error) {
    const e = dbError(error);
    return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { code: e.code });
  }
  const result = data as { reported_user_id: string; reporters: number; hidden: boolean };
  if (result.hidden) revalidateTag('board', { expire: 0 });

  if (result.hidden || b.reason === 'underage' || b.reason === 'scam_or_money') {
    after(() =>
      notifyAdmins({
        kind: 'report',
        ref: result.reported_user_id,
        actorId: user.id,
      })
    );
  }
  return json({ ok: true, hidden: result.hidden });
}
