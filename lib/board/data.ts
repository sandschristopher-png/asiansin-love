/**
 * Server-side reads for the Weekly Board. Public reads go through the anon client and the definer functions
 * (public_board, public_table, board_counts), so visitors only ever receive table, venue, host first name and Met IRL
 * count. Member reads use the member's session (RLS). Every read degrades to an empty result when Supabase is not
 * configured or a call fails, so a page never crashes on the board.
 */
import { publicDb, sessionDb, serviceDb } from '@/lib/server/clients';
import type { BoardCounts, BoardTable, IntroCardRow, MemberCard, Spot } from '@/lib/board/types';
import { previewCounts, previewFixturesOn, previewTables, SEED_SPOTS } from '@/lib/board/previewFixtures';
import { liveTables } from '@/lib/board/expiry';
import { CITY_SLUGS, type CitySlug } from '@/lib/markets';

const EMPTY_COUNTS: BoardCounts = { tables_open: 0, people_around: 0, tables_wrapped: 0 };

export async function getBoard(city: CitySlug | null, limit = 60): Promise<BoardTable[]> {
  if (previewFixturesOn()) return previewTables(city, new Date()).slice(0, limit);
  const db = publicDb();
  if (!db) return [];
  const { data, error } = await db.rpc('public_board', { p_city: city, p_limit: limit });
  if (error) {
    console.error('[board] public_board failed:', error.message);
    return [];
  }
  // The database already filters on ends_at; filtering again keeps a cached render from showing an ended table.
  return liveTables((data ?? []) as BoardTable[], new Date());
}

export async function getPublicTable(id: string): Promise<BoardTable | null> {
  if (previewFixturesOn()) return previewTables(null, new Date()).find((t) => t.id === id) ?? null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = publicDb();
  if (!db) return null;
  const { data, error } = await db.rpc('public_table', { p_id: id });
  if (error) return null;
  return ((data ?? []) as BoardTable[])[0] ?? null;
}

export async function getCounts(city: CitySlug): Promise<BoardCounts> {
  if (previewFixturesOn()) return previewCounts(city, new Date());
  const db = publicDb();
  if (!db) return EMPTY_COUNTS;
  const { data, error } = await db.rpc('board_counts', { p_city: city });
  if (error || !data) return EMPTY_COUNTS;
  const row = (Array.isArray(data) ? data[0] : data) as BoardCounts | undefined;
  return row ?? EMPTY_COUNTS;
}

export async function getAllCounts(): Promise<Record<CitySlug, BoardCounts>> {
  const entries = await Promise.all(CITY_SLUGS.map(async (c) => [c, await getCounts(c)] as const));
  return Object.fromEntries(entries) as Record<CitySlug, BoardCounts>;
}

export async function getSpots(city: CitySlug | null = null): Promise<Spot[]> {
  if (previewFixturesOn()) return SEED_SPOTS.filter((s) => !city || s.city === city);
  const db = publicDb();
  if (!db) return [];
  let q = db.from('spots').select('id, slug, city, district, name, kind, lat, lng').order('name');
  if (city) q = q.eq('city', city);
  const { data, error } = await q;
  if (error) return [];
  return (data ?? []) as Spot[];
}

/** The member's own Intro Card (any status), or null. */
export async function getMyCard(userId: string): Promise<IntroCardRow | null> {
  const db = await sessionDb();
  if (!db) return null;
  const { data } = await db.from('intro_cards').select('*').eq('user_id', userId).maybeSingle();
  return (data as IntroCardRow | null) ?? null;
}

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
