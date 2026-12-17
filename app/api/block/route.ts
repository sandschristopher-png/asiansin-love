import { NextResponse } from 'next/server';
import { fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';

/** Never show again: a permanent, two-way hide. Pending intros between the pair are withdrawn. */
export async function POST(req: Request) {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<{ user?: unknown }>(req);
  if (!b || !isUuid(b.user)) return fail('Member not found.', 404);
  if (b.user === user.id) return fail('You cannot block yourself.');

  const { error } = await db.from('never_show_again').upsert({ blocker_id: user.id, blocked_id: b.user }, { onConflict: 'blocker_id,blocked_id', ignoreDuplicates: true });
  if (error) {
    if (error.code === '23503') return fail('Member not found.', 404);
    return fail('Could not block. Please try again.', 500);
  }
  await db
    .from('say_hi_intros')
    .update({ status: 'withdrawn', responded_at: new Date().toISOString() })
    .eq('status', 'pending')
    .or(`and(sender_id.eq.${user.id},recipient_id.eq.${b.user}),and(sender_id.eq.${b.user},recipient_id.eq.${user.id})`);
  return json({ ok: true });
}
