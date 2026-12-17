import { NextResponse } from 'next/server';
import { verifyAdminCaller } from '@/lib/adminAuth';
import { isUuid, readJson } from '@/lib/server/api';
import { notifyFraudBanContacts } from '@/lib/board/fraudBan';

/**
 * Super admins only. Hides the banned member's Intro Card and tables, then sends a fraud_ban safety notice to every
 * member who shared a Meetup Pass or intro with them. Names are not included in the notice.
 */
export async function POST(req: Request) {
  const auth = await verifyAdminCaller('super_admin');
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const b = await readJson<{ user?: unknown }>(req);
  if (!b || !isUuid(b.user)) return NextResponse.json({ error: 'Invalid member.' }, { status: 400 });

  const result = await notifyFraudBanContacts(auth.supabase, b.user);
  if (!result.ok) return NextResponse.json({ error: 'Could not apply the ban.' }, { status: 500 });
  return NextResponse.json({ ok: true, notified: result.notified });
}
