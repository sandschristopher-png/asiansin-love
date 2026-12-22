/**
 * The admin report queue (app/admin/reports): open content_reports grouped by target, with enough context to decide
 * Restore, Remove or Ban. Read with the service role by staff only (app/admin/layout.tsx and verifyAdminCaller gate it).
 * Items already hidden by the two-reporter rule come first.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { cityName } from '@/lib/markets';

export const REPORT_KINDS = ['intro_card', 'table', 'pass_note', 'member'] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];
export const REPORT_ACTIONS = ['restore', 'remove', 'ban'] as const;
export type ReportAction = (typeof REPORT_ACTIONS)[number];

export const isReportKind = (v: unknown): v is ReportKind => (REPORT_KINDS as readonly unknown[]).includes(v);
export const isReportAction = (v: unknown): v is ReportAction => (REPORT_ACTIONS as readonly unknown[]).includes(v);

export const REASON_LABEL: Record<string, string> = {
  scam_or_money: 'Money, gifts or crypto',
  off_platform_push: 'Pushed to another app',
  harassment: 'Harassment or sexual comments',
  fake_or_impersonation: 'Fake or impersonation',
  underage: 'May be under 18',
  no_show_or_unsafe: 'Unsafe meetup',
  other: 'Something else',
};

export const KIND_LABEL: Record<ReportKind, string> = {
  intro_card: 'Intro card',
  table: 'Meetup card',
  pass_note: 'Pass note',
  member: 'Member',
};

export interface QueueItem {
  key: string;
  kind: ReportKind;
  target_id: string;
  reported_user_id: string;
  reported_name: string;
  /** Hidden from the board right now (two-reporter auto-hide, or removed earlier). */
  hidden: boolean;
  reporters: number;
  reasons: string[];
  details: string[];
  first_at: string;
  last_at: string;
  preview: { title: string; body: string | null; meta: string | null };
}

interface ReportRow {
  target_kind: ReportKind;
  target_id: string;
  reported_user_id: string;
  reporter_id: string;
  reason: string;
  details: string | null;
  created_at: string;
}

type CardRow = { user_id: string; display_name: string; city: string; district: string; intro: string; moderation_status: string };
type TableRow = { id: string; code: string; title: string; city: string; status: string; ends_at: string; note: string | null };
type NoteRow = { id: string; body: string; status: string };

export async function loadReportQueue(db: SupabaseClient): Promise<QueueItem[]> {
  const { data, error } = await db
    .from('content_reports')
    .select('target_kind, target_id, reported_user_id, reporter_id, reason, details, created_at')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) {
    console.error('[reportQueue] content_reports read failed:', error.message);
    return [];
  }
  const rows = (data ?? []) as ReportRow[];
  if (rows.length === 0) return [];

  const ids = (kind: ReportKind) => Array.from(new Set(rows.filter((r) => r.target_kind === kind).map((r) => r.target_id)));
  const people = Array.from(new Set([...rows.map((r) => r.reported_user_id), ...ids('intro_card'), ...ids('member')]));
  const [cards, tables, notes] = await Promise.all([
    db.from('intro_cards').select('user_id, display_name, city, district, intro, moderation_status').in('user_id', people),
    ids('table').length ? db.from('hangout_tables').select('id, code, title, city, status, ends_at, note').in('id', ids('table')) : Promise.resolve({ data: [] }),
    ids('pass_note').length ? db.from('pass_notes').select('id, body, status').in('id', ids('pass_note')) : Promise.resolve({ data: [] }),
  ]);
  return groupReports(rows, (cards.data ?? []) as CardRow[], (tables.data ?? []) as TableRow[], (notes.data ?? []) as NoteRow[]);
}

/** Pure grouping step, shared with the preview fixtures and unit tests. */
export function groupReports(rows: ReportRow[], cards: CardRow[], tables: TableRow[], notes: NoteRow[]): QueueItem[] {
  const cardOf = new Map(cards.map((c) => [c.user_id, c]));
  const tableOf = new Map(tables.map((t) => [t.id, t]));
  const noteOf = new Map(notes.map((n) => [n.id, n]));
  const groups = new Map<string, ReportRow[]>();
  for (const r of rows) {
    const key = `${r.target_kind}:${r.target_id}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }

  const items: QueueItem[] = [];
  for (const [key, list] of groups) {
    const head = list[0];
    const times = list.map((r) => r.created_at).sort();
    const card = cardOf.get(head.reported_user_id);
    const name = card?.display_name.split(/\s+/)[0] ?? 'Member';
    let hidden = false;
    let preview: QueueItem['preview'];
    if (head.target_kind === 'intro_card' || head.target_kind === 'member') {
      const c = cardOf.get(head.target_id);
      hidden = c?.moderation_status === 'hidden';
      preview = c
        ? { title: c.display_name, body: c.intro, meta: `${cityName(c.city)} | ${c.district}` }
        : { title: name, body: null, meta: 'No intro card on file' };
    } else if (head.target_kind === 'table') {
      const t = tableOf.get(head.target_id);
      hidden = t?.status === 'hidden';
      preview = t
        ? { title: t.title, body: t.note, meta: `${t.code} | ${cityName(t.city)} | ${t.status}` }
        : { title: 'Meetup card removed', body: null, meta: null };
    } else {
      const n = noteOf.get(head.target_id);
      hidden = n?.status === 'hidden';
      preview = { title: `Note from ${name}`, body: n?.body ?? null, meta: 'Meetup pass thread' };
    }
    items.push({
      key,
      kind: head.target_kind,
      target_id: head.target_id,
      reported_user_id: head.reported_user_id,
      reported_name: name,
      hidden,
      reporters: new Set(list.map((r) => r.reporter_id)).size,
      reasons: Array.from(new Set(list.map((r) => r.reason))),
      details: list.map((r) => r.details).filter((d): d is string => Boolean(d)),
      first_at: times[0],
      last_at: times[times.length - 1],
      preview,
    });
  }
  return items.sort((a, b) => Number(b.hidden) - Number(a.hidden) || b.reporters - a.reporters || b.last_at.localeCompare(a.last_at));
}

/** Sample queue for local preview screenshots only (callers check previewFixturesOn()). */
export function previewReportQueue(now: Date): QueueItem[] {
  const t = now.getTime();
  const at = (min: number) => new Date(t - min * 60_000).toISOString();
  const u = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const rows: ReportRow[] = [
    { target_kind: 'intro_card', target_id: u(21), reported_user_id: u(21), reporter_id: u(2), reason: 'scam_or_money', details: 'Asked me to send GCash for a taxi before we had even met.', created_at: at(95) },
    { target_kind: 'intro_card', target_id: u(21), reported_user_id: u(21), reporter_id: u(3), reason: 'off_platform_push', details: null, created_at: at(40) },
    { target_kind: 'table', target_id: u(31), reported_user_id: u(22), reporter_id: u(4), reason: 'other', details: 'Venue looks like a private condo, not a public spot.', created_at: at(18) },
    { target_kind: 'pass_note', target_id: u(41), reported_user_id: u(23), reporter_id: u(5), reason: 'harassment', details: null, created_at: at(7) },
  ];
  const cards: CardRow[] = [
    { user_id: u(21), display_name: 'Marco', city: 'cebu-city', district: 'IT Park', intro: 'New here and looking for friends. Message me for a quick hello.', moderation_status: 'hidden' },
    { user_id: u(22), display_name: 'Dee', city: 'manila', district: 'BGC', intro: 'Hosting a small coffee meetup this weekend.', moderation_status: 'active' },
    { user_id: u(23), display_name: 'Kris', city: 'phnom-penh', district: 'BKK1', intro: 'Coffee and long walks along the river.', moderation_status: 'active' },
  ];
  const tables: TableRow[] = [{ id: u(31), code: 'BG-7Q', title: 'Coffee at my place near High Street', city: 'manila', status: 'open', ends_at: at(-600), note: 'Ask the guard for unit 12B.' }];
  const notes: NoteRow[] = [{ id: u(41), body: 'You looked better in your photo. Are you coming alone?', status: 'visible' }];
  return groupReports(rows, cards, tables, notes);
}
