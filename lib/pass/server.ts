/**
 * Server-side Table Pass loading for the pass routes and page: the pass, its participants and its venue, only when the
 * caller is a participant.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export interface PassParticipant {
  user_id: string;
  role: 'host' | 'guest' | 'member';
  checked_in_at: string | null;
  location_verified: boolean;
  no_show: boolean;
}

export interface PassContext {
  id: string;
  kind: 'table' | 'intro';
  table_id: string | null;
  intro_id: string | null;
  spot_id: string | null;
  starts_at: string | null;
  ends_at: string | null;
  participants: PassParticipant[];
  spot: { id: string; name: string; district: string; city: string; lat: number; lng: number; coords_verified: boolean; kind: string } | null;
  table: { id: string; code: string; title: string; status: string; host_id: string; time_slot: string; event_date: string; group_size: string; intent_tag: string; note: string | null } | null;
}

export async function loadPass(db: SupabaseClient, passId: string, userId: string): Promise<PassContext | null> {
  const { data: pass } = await db
    .from('table_passes')
    .select('id, kind, table_id, intro_id, spot_id, starts_at, ends_at')
    .eq('id', passId)
    .maybeSingle();
  if (!pass) return null;
  const { data: people } = await db
    .from('pass_participants')
    .select('user_id, role, checked_in_at, location_verified, no_show')
    .eq('pass_id', passId);
  const participants = (people ?? []) as PassParticipant[];
  if (!participants.some((p) => p.user_id === userId)) return null;

  const [spot, table] = await Promise.all([
    pass.spot_id
      ? db.from('spots').select('id, name, district, city, lat, lng, coords_verified, kind').eq('id', pass.spot_id).maybeSingle()
      : Promise.resolve({ data: null }),
    pass.table_id
      ? db.from('hangout_tables').select('id, code, title, status, host_id, time_slot, event_date, group_size, intent_tag, note').eq('id', pass.table_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  return { ...(pass as Omit<PassContext, 'participants' | 'spot' | 'table'>), participants, spot: spot.data as PassContext['spot'], table: table.data as PassContext['table'] };
}

/** Short display code for intro passes, which have no table code. */
export function passCode(ctx: Pick<PassContext, 'id' | 'table'>): string {
  return ctx.table?.code ?? `IN-${ctx.id.replace(/-/g, '').slice(0, 2).toUpperCase()}`;
}
