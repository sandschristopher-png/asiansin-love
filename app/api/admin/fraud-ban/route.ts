import { NextResponse } from 'next/server';
import { verifyAdminCaller } from '@/lib/adminAuth';
import { isUuid, readJson } from '@/lib/server/api';
import { notifyBoard } from '@/lib/board/notify';

/**
 * Super admins only. Hides the banned member's Intro Card and tables, then sends a fraud_ban safety notice to every
 * member who shared a Table Pass or intro with them. Names are not included in the notice.
 */
export async function POST(req: Request) {
  const auth = await verifyAdminCaller('super_admin');
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const b = await readJson<{ user?: unknown }>(req);
  if (!b || !isUuid(b.user)) return NextResponse.json({ error: 'Invalid member.' }, { status: 400 });

  const db = auth.supabase;
  const { data, error } = await db.rpc('fraud_ban_contacts', { p_banned: b.user });
  if (error) return NextResponse.json({ error: 'Could not apply the ban.' }, { status: 500 });

  const contacts = ((data ?? []) as { contact_id: string }[]).map((r) => r.contact_id);
  await Promise.all(
    contacts.map((id) =>
      notifyBoard(db, id, {
        type: 'fraud_ban',
        title: 'Safety notice about a recent contact',
        description: 'A member you met through a Table Pass was removed for fraud. Never send money to anyone you meet here. If you did, contact support.',
        link: '/safety#money',
        ref: String(b.user),
      })
    )
  );
  return NextResponse.json({ ok: true, notified: contacts.length });
}
