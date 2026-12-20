/**
 * Server-side reads for the Weekly Board. Public reads go through the anon client and the definer functions
 * (public_board, public_table, board_counts) plus short-lived signed host portrait URLs so meetup cards display the
 * creator's photo without exposing member IDs or private storage paths. Cached briefly under the 'board' tag and
 * purged immediately whenever a meetup, seat, or Intro Card changes.
 */
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { publicDb, sessionDb, serviceDb } from '@/lib/server/clients';
import type { BoardCounts, BoardTable, IntroCardRow, MemberCard } from '@/lib/board/types';
import { previewCounts, previewFixturesOn, previewTables } from '@/lib/board/previewFixtures';
import { liveTables } from '@/lib/board/expiry';
import { CITY_SLUGS, type CitySlug } from '@/lib/markets';

const EMPTY_COUNTS: BoardCounts = { tables_open: 0, people_around: 0, tables_wrapped: 0 };
const PHOTO_URL_SECONDS = 60 * 60;

/** Short-lived signed URLs for private member photos (bucket intro-photos). */
export async function signPhotos(paths: (string | null)[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const wanted = Array.from(new Set(paths.filter((p): p is string => !!p)));
  const db = serviceDb();
  if (!db || wanted.length === 0) return out;
  const { data } = await db.storage.from('intro-photos').createSignedUrls(wanted, PHOTO_URL_SECONDS);
  for (const row of data ?? []) if (row.path && row.signedUrl) out.set(row.path, row.signedUrl);
  return out;
}

/** Attaches the creator's signed Intro Card portrait URL (if active and uploaded) to public board rows. */
async function attachHostPhotos(rows: BoardTable[]): Promise<BoardTable[]> {
  if (rows.length === 0) return rows;
  const db = serviceDb();
  if (!db) return rows;
  try {
    const ids = rows.map((r) => r.id);
    const { data: tableHosts } = await db.from('hangout_tables').select('id, host_id').in('id', ids);
    if (!tableHosts || tableHosts.length === 0) return rows;
    const hostByTable = new Map<string, string>();
    const hostIds = new Set<string>();
    for (const row of tableHosts as { id: string; host_id: string }[]) {
      if (row.id && row.host_id) {
        hostByTable.set(row.id, row.host_id);
        hostIds.add(row.host_id);
      }
    }
    if (hostIds.size === 0) return rows;
    const { data: cards } = await db
      .from('intro_cards')
      .select('user_id, photo_url')
      .in('user_id', Array.from(hostIds))
      .eq('moderation_status', 'active');
    const pathByHost = new Map<string, string>();
    for (const c of (cards ?? []) as { user_id: string; photo_url: string | null }[]) {
      if (c.user_id && c.photo_url) pathByHost.set(c.user_id, c.photo_url);
    }
    if (pathByHost.size === 0) return rows;
    const signed = await signPhotos(Array.from(pathByHost.values()));
    return rows.map((r) => {
      const hostId = hostByTable.get(r.id);
      const path = hostId ? pathByHost.get(hostId) : undefined;
      return { ...r, host_photo: path ? signed.get(path) ?? null : null };
    });
  } catch {
    return rows;
  }
}

const fetchCachedCityBoard = unstable_cache(
  async (city: CitySlug): Promise<BoardTable[]> => {
    const db = publicDb();
    if (!db) throw new Error('Supabase not configured');
    const { data, error } = await db.rpc('public_board', { p_city: city, p_limit: 120 });
    if (error) {
      console.error('[board] public_board failed:', error.message);
      throw new Error(error.message);
    }
    return attachHostPhotos((data ?? []) as BoardTable[]);
  },
  ['public-city-board-v3'],
  { revalidate: 20, tags: ['board'] }
);

const fetchCachedCounts = unstable_cache(
  async (city: CitySlug): Promise<BoardCounts> => {
    const db = publicDb();
    if (!db) throw new Error('Supabase not configured');
    const { data, error } = await db.rpc('board_counts', { p_city: city });
    if (error || !data) throw new Error(error?.message || 'board_counts empty');
    const row = (Array.isArray(data) ? data[0] : data) as BoardCounts | undefined;
    return row ?? EMPTY_COUNTS;
  },
  ['board-counts-v3'],
  { revalidate: 20, tags: ['board'] }
);

export const getBoard = cache(async (city: CitySlug | null, limit = 60): Promise<BoardTable[]> => {
  if (previewFixturesOn()) return previewTables(city, new Date()).slice(0, limit);
  try {
    if (city) {
      const rows = await fetchCachedCityBoard(city);
      return liveTables(rows, new Date()).slice(0, limit);
    }
    const lists = await Promise.all(CITY_SLUGS.map((c) => fetchCachedCityBoard(c)));
    const merged = lists
      .flat()
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at) || a.code.localeCompare(b.code));
    return liveTables(merged, new Date()).slice(0, limit);
  } catch {
    return [];
  }
});

const fetchCachedPublicTable = unstable_cache(
  async (id: string): Promise<BoardTable | null> => {
    const db = publicDb();
    if (!db) return null;
    const { data, error } = await db.rpc('public_table', { p_id: id });
    if (error) return null;
    const row = ((data ?? []) as BoardTable[])[0] ?? null;
    if (!row) return null;
    const [enriched] = await attachHostPhotos([row]);
    return enriched ?? row;
  },
  ['public-table-v2'],
  { revalidate: 20, tags: ['board'] }
);

export const getPublicTable = cache(async (id: string): Promise<BoardTable | null> => {
  if (previewFixturesOn()) return previewTables(null, new Date()).find((t) => t.id === id) ?? null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  try {
    const row = await fetchCachedPublicTable(id);
    if (!row) return null;
    return liveTables([row], new Date())[0] ?? null;
  } catch {
    return null;
  }
});

export const getCounts = cache(async (city: CitySlug): Promise<BoardCounts> => {
  if (previewFixturesOn()) return previewCounts(city, new Date());
  try {
    return await fetchCachedCounts(city);
  } catch {
    return EMPTY_COUNTS;
  }
});

export async function getAllCounts(): Promise<Record<CitySlug, BoardCounts>> {
  const entries = await Promise.all(CITY_SLUGS.map(async (c) => [c, await getCounts(c)] as const));
  return Object.fromEntries(entries) as Record<CitySlug, BoardCounts>;
}

/** The member's own Intro Card (any status), or null. */
export async function getMyCard(userId: string): Promise<IntroCardRow | null> {
  const db = await sessionDb();
  if (!db) return null;
  const { data } = await db.from('intro_cards').select('*').eq('user_id', userId).maybeSingle();
  return (data as IntroCardRow | null) ?? null;
}

/** Live Intro Cards in a city for a signed-in member (RLS hides blocked pairs and hidden or expired cards). */
export async function getMembers(city: CitySlug): Promise<MemberCard[]> {
  const db = await sessionDb();
  if (!db) return [];
  const { data, error } = await db
    .from('intro_cards')
    .select('*')
    .eq('city', city)
    .eq('moderation_status', 'active')
    .gt('active_until', new Date().toISOString())
    .order('active_until', { ascending: false })
    .limit(120);
  if (error || !data) return [];
  const cards = data as IntroCardRow[];
  const [photos, trust] = await Promise.all([
    signPhotos(cards.map((c) => c.photo_url)),
    db.from('member_trust').select('user_id, met_irl_count').in('user_id', cards.map((c) => c.user_id)),
  ]);
  const met = new Map<string, number>((trust.data ?? []).map((r: { user_id: string; met_irl_count: number }) => [r.user_id, r.met_irl_count]));
  return cards.map((c) => ({ ...c, photo: c.photo_url ? photos.get(c.photo_url) ?? null : null, met_irl: met.get(c.user_id) ?? 0 }));
}

export async function getTrust(userId: string): Promise<{ met_irl_count: number; no_show_count: number; cooldown_until: string | null }> {
  const db = await sessionDb();
  const empty = { met_irl_count: 0, no_show_count: 0, cooldown_until: null };
  if (!db) return empty;
  const { data } = await db.from('member_trust').select('met_irl_count, no_show_count, cooldown_until').eq('user_id', userId).maybeSingle();
  return (data as typeof empty | null) ?? empty;
}
