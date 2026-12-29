import type { SupabaseClient } from '@supabase/supabase-js';
import { signPhotos } from '@/lib/board/data';

export interface AccountBadge {
  name: string | null;
  initial: string | null;
  avatar: string | null;
}

const firstChar = (value: string | null | undefined): string | null => {
  const s = value?.trim();
  if (!s) return null;
  return Array.from(s)[0]?.toUpperCase() ?? null;
};

/** Compact identity for the signed-in header menu: first name, initial, and signed intro-card portrait if one exists. */
export async function accountBadge(db: SupabaseClient, user: { id: string; email?: string | null }): Promise<AccountBadge> {
  const { data } = await db.from('intro_cards').select('display_name, photo_url').eq('user_id', user.id).maybeSingle();
  const display = (data?.display_name as string | null | undefined)?.trim() || null;
  const name = display ? display.split(/\s+/)[0] : null;
  const initial = firstChar(name) ?? firstChar(user.email);
  const path = (data?.photo_url as string | null | undefined) ?? null;
  const avatar = path ? (await signPhotos([path])).get(path) ?? null : null;
  return { name, initial, avatar };
}
