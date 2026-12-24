/**
 * Server-side Meetup Pass loading for the pass routes and page: the pass, its participants and its meetup, only when the
 * caller is a participant.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export interface PassParticipant {
  user_id: string;
  role: 'host' | 'guest' | 'member';
  checked_in_at: string | null;
  no_show: boolean;
}

export interface PassContext {
  id: string;
  kind: 'table' | 'intro';
  table_id: string | null;
  intro_id: string | null;
  city: string | null;
  place: string | null;
  starts_at: string | null;
  ends_at: string | null;
  participants: PassParticipant[];
  table: { id: string; code: string; title: string; status: string; host_id: string; time_slot: string; event_date: string; group_size: string; intent_tag: string; note: string | null; dropped_to_two_at?: string | null } | null;
}

export async function loadPass(db: SupabaseClient, passId: string, userId: string): Promise<PassContext | null> {
  const { data: pass } = await db
    .from('table_passes')
    .select('id, kind, table_id, intro_id, city, place, starts_at, ends_at')
    .eq('id', passId)
    .maybeSingle();
  if (!pass) return null;
  const { data: people } = await db
    .from('pass_participants')
    .select('user_id, role, checked_in_at, no_show')
    .eq('pass_id', passId);
  const participants = (people ?? []) as PassParticipant[];
  if (!participants.some((p) => p.user_id === userId)) return null;

  const table = pass.table_id
    ? await db.from('hangout_tables').select('id, code, title, status, host_id, time_slot, event_date, group_size, intent_tag, note, dropped_to_two_at').eq('id', pass.table_id).maybeSingle()
    : { data: null };
  return { ...(pass as Omit<PassContext, 'participants' | 'table'>), participants, table: table.data as PassContext['table'] };
}

/** Short display code for intro passes, which have no table code. */
export function passCode(ctx: Pick<PassContext, 'id' | 'table'>): string {
  return ctx.table?.code ?? `IN-${ctx.id.replace(/-/g, '').slice(0, 2).toUpperCase()}`;
}

/** The group chat of an approved meetup closes with its time slot, or when the meetup is cancelled or hidden. It stays readable. */
export function chatClosed(ctx: Pick<PassContext, 'kind' | 'ends_at' | 'table'>, now = Date.now()): boolean {
  if (ctx.table && (ctx.table.status === 'cancelled' || ctx.table.status === 'hidden')) return true;
  return ctx.kind === 'table' && Boolean(ctx.ends_at) && Date.parse(ctx.ends_at!) <= now;
}
