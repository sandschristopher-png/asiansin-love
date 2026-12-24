import type { SupabaseClient } from '@supabase/supabase-js';

export interface ActiveChat {
  /** The pass id: the chat belongs to it. */
  id: string;
  title: string;
  ends_at: string;
}

type Row = { pass_id: string; table_passes: { ends_at: string; starts_at: string; hangout_tables: { title: string } } };

/**
 * The chats behind the pill: confirmed meetups only (host or approved guest, with somebody else on the pass), on the
 * board and not over yet, soonest first. Never intros. A failure hides the pill rather than the bell.
 */
export async function activeChats(db: SupabaseClient, userId: string): Promise<ActiveChat[]> {
  const { data, error } = await db
    .from('pass_participants')
    .select('pass_id, table_passes!inner(starts_at, ends_at, hangout_tables!inner(title))')
    .eq('user_id', userId)
    .eq('table_passes.kind', 'table')
    .gt('table_passes.ends_at', new Date().toISOString())
    .in('table_passes.hangout_tables.status', ['open', 'full']);
  if (error) {
    console.warn('[chats] load failed:', error.message);
    return [];
  }
  const rows = (data ?? []) as unknown as Row[];
  if (rows.length === 0) return [];
  const { data: others } = await db.from('pass_participants').select('pass_id').in('pass_id', rows.map((r) => r.pass_id)).neq('user_id', userId);
  const shared = new Set((others ?? []).map((o) => o.pass_id as string));
  return rows
    .filter((r) => shared.has(r.pass_id))
    .sort((a, b) => a.table_passes.starts_at.localeCompare(b.table_passes.starts_at))
    .map((r) => ({ id: r.pass_id, title: r.table_passes.hangout_tables.title, ends_at: r.table_passes.ends_at }));
}
