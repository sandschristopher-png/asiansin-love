/**
 * What happens when a meetup changes after seats were given: a guest gives up a seat, or the host moves or cancels it.
 * The database does the work (leave_seat, reschedule_meetup); this file tells everyone it affects.
 * actorId stays empty, so a notice survives if the person who left deletes their account.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { boardName, notifyBoard } from '@/lib/board/notify';

export interface LeaveResult {
  going: number;
  host_id: string;
  promoted: string[];
}

async function tableInfo(db: SupabaseClient, tableId: string) {
  const [{ data: t }, { data: pass }, { data: seats }] = await Promise.all([
    db.from('hangout_tables').select('code, host_id').eq('id', tableId).maybeSingle(),
    db.from('table_passes').select('id').eq('table_id', tableId).maybeSingle(),
    db.from('seat_requests').select('requester_id, status').eq('table_id', tableId).in('status', ['approved', 'pending', 'waitlisted']),
  ]);
  const rows = (seats ?? []) as { requester_id: string; status: string }[];
  return {
    code: (t?.code as string | undefined) ?? 'your meetup',
    passLink: pass?.id ? `/pass/${pass.id}` : '/me',
    approved: rows.filter((r) => r.status === 'approved').map((r) => r.requester_id),
    waiting: rows.filter((r) => r.status !== 'approved').map((r) => r.requester_id),
  };
}

/** After leave_seat(). When two are left, the host AND the other guest are told, so nobody walks into a surprise. */
export async function notifySeatLeft(db: SupabaseClient, tableId: string, leaverName: string, r: LeaveResult): Promise<void> {
  const t = await tableInfo(db, tableId);
  const two = r.going === 2;
  const queue = t.waiting.length === 0 ? '' : t.waiting.length === 1 ? ' One person is asking for the seat.' : ` ${t.waiting.length} people are asking for the seat.`;
  const jobs = [
    two
      ? notifyBoard(db, r.host_id, { type: 'down_to_two', title: `${t.code} is down to 2 people`, description: `${leaverName} gave up a seat. Keep it, move it, or cancel.${queue}`, link: t.passLink, ref: tableId })
      : notifyBoard(db, r.host_id, { type: 'seat_left', title: `${leaverName} gave up a seat at ${t.code}`, description: `${r.going === 1 ? 'Only you are going right now.' : `${r.going} people are still going.`}${queue}`, link: '/me#requests', ref: tableId }),
    ...r.promoted.map((id) =>
      notifyBoard(db, id, { type: 'waitlist_open', title: `A seat opened at ${t.code}`, description: 'The host has your request now and will decide.', link: `/meetups/${tableId}`, ref: tableId, tableId })
    ),
  ];
  if (two) {
    for (const id of t.approved) {
      jobs.push(notifyBoard(db, id, { type: 'down_to_two', title: `${t.code} is down to 2 people`, description: 'A guest gave up a seat, so it is just you and the host. You can keep your seat, ask to move it, or give it up.', link: t.passLink, ref: tableId }));
    }
  }
  await Promise.all(jobs);
}

export async function notifyMoved(db: SupabaseClient, tableId: string, when: string): Promise<void> {
  const t = await tableInfo(db, tableId);
  await Promise.all([
    ...t.approved.map((id) => notifyBoard(db, id, { type: 'meetup_moved', title: `${t.code} moved to ${when}`, description: 'If the new time does not work, you can give up your seat.', link: t.passLink, ref: tableId, tableId })),
    ...t.waiting.map((id) => notifyBoard(db, id, { type: 'meetup_moved', title: `${t.code} moved to ${when}`, description: 'If the new time does not work, you can withdraw your request.', link: `/meetups/${tableId}`, ref: tableId, tableId })),
  ]);
}

export async function notifyCancelled(db: SupabaseClient, tableId: string): Promise<void> {
  const t = await tableInfo(db, tableId);
  await Promise.all(
    [...t.approved, ...t.waiting].map((id) =>
      notifyBoard(db, id, { type: 'meetup_cancelled', title: `${t.code} was cancelled`, description: 'The host cancelled this meetup. Other meetups are open this week.', link: '/meetups', ref: tableId, tableId })
    )
  );
}

/** Before an account is deleted: give up upcoming seats and tell guests of hosted meetups. Best effort. */
export async function releaseMeetups(db: SupabaseClient, userId: string): Promise<void> {
  try {
    const now = new Date().toISOString();
    const [{ data: hosted }, { data: seats }] = await Promise.all([
      db.from('hangout_tables').update({ status: 'cancelled' }).eq('host_id', userId).in('status', ['open', 'full']).select('id, ends_at'),
      db.from('seat_requests').select('table_id').eq('requester_id', userId).eq('status', 'approved'),
    ]);
    for (const t of (hosted ?? []) as { id: string; ends_at: string }[]) if (t.ends_at > now) await notifyCancelled(db, t.id);
    const name = await boardName(db, userId);
    for (const s of (seats ?? []) as { table_id: string }[]) {
      const { data, error } = await db.rpc('leave_seat', { p_user: userId, p_table: s.table_id });
      if (!error && data) await notifySeatLeft(db, s.table_id, name, data as LeaveResult);
    }
  } catch (err) {
    console.warn('[releaseMeetups] failed:', err);
  }
}
