import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { verifyAdminCaller } from '@/lib/adminAuth';
import { canActOn, setBanned } from '@/lib/adminActions';
import { dbError, isUuid, readJson } from '@/lib/server/api';
import { notifyFraudBanContacts } from '@/lib/board/fraudBan';
import { isReportAction, isReportKind } from '@/lib/board/reportQueue';

/**
 * Resolves every open report on one target from the admin queue.
 *   restore  moderators+  un-hide the target, dismiss its reports.
 *   remove   moderators+  keep the target hidden, close its reports as actioned.
 *   ban      super admins remove, close every open report against the member, ban the account (profiles + Auth) and
 *                         send the fraud_ban safety notice to everyone who met them through the board.
 */
export async function POST(req: Request) {
  const b = await readJson<{ kind?: unknown; target?: unknown; action?: unknown }>(req);
  if (!b || !isReportKind(b.kind) || !isUuid(b.target) || !isReportAction(b.action)) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
  const auth = await verifyAdminCaller(b.action === 'ban' ? 'super_admin' : 'moderator');
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const db = auth.supabase;

  if (b.action === 'ban') {
    const { data: row } = await db
      .from('content_reports')
      .select('reported_user_id')
      .eq('target_kind', b.kind)
      .eq('target_id', b.target)
      .limit(1)
      .maybeSingle();
    if (!row) return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
    const allowed = await canActOn(db, auth.role, auth.adminId, row.reported_user_id as string);
    if (!allowed.ok) return NextResponse.json({ error: allowed.error }, { status: allowed.status });
  }

  const { data, error } = await db.rpc('resolve_content_reports', {
    p_admin: auth.adminId,
    p_kind: b.kind,
    p_target: b.target,
    p_action: b.action,
  });
  if (error) {
    const { code } = dbError(error);
    if (code === 'REPORT_TARGET_NOT_FOUND') return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
    console.error('[admin/content-reports] resolve failed:', error.message);
    return NextResponse.json({ error: 'Could not resolve the report.' }, { status: 500 });
  }
  const result = data as { reported_user_id: string; resolved: number };
  revalidateTag('board', { expire: 0 });

  let notified = 0;
  if (b.action === 'ban') {
    const banned = await setBanned(db, result.reported_user_id, true);
    if (!banned.ok) return NextResponse.json({ error: banned.error }, { status: banned.status });
    const fraud = await notifyFraudBanContacts(db, result.reported_user_id);
    if (fraud.ok) notified = fraud.notified;
  }

  // Clear the staff alert once nothing is left open against this member.
  const { count } = await db
    .from('content_reports')
    .select('id', { count: 'exact', head: true })
    .eq('reported_user_id', result.reported_user_id)
    .eq('status', 'open');
  if (!count) {
    await db.from('notifications').update({ is_read: true }).eq('type', 'admin_report').eq('payload->>ref', result.reported_user_id);
  }

  return NextResponse.json({ ok: true, resolved: result.resolved, notified });
}
