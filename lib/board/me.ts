/**
 * Everything My board shows, read with the service role and always filtered to the signed-in member's own rows (or rows
 * addressed to them). Names come from Intro Cards; nothing here exposes contact details.
 */
import { serviceDb } from '@/lib/server/clients';
import type { CitySlug, TimeSlot } from '@/lib/markets';
import { NOTICE_LIMIT, NOTICE_TYPES, noticesSince, type Notice } from '@/lib/board/notices';
import { isDownToTwo } from '@/lib/board/expiry';
import type { DownToTwoProps } from '@/components/board/SeatChanges';

export interface HostedTable {
  id: string;
  code: string;
  title: string;
  city: CitySlug;
  event_date: string;
  time_slot: string;
  status: string;
  seats_total: number;
  /** The public place the host typed. */
  place: string;
  ends_at: string;
  is_private?: boolean;
  pass_id: string | null;
  requests: { id: string; requester_id: string; name: string; district: string; intro: string; met_irl: number; status: string }[];
}

export interface MyRequest {
  table_id: string;
  code: string;
  title: string;
  event_date: string;
  time_slot: string;
  status: string;
  pass_id: string | null;
}

export interface IncomingIntro {
  id: string;
  sender_id: string;
  name: string;
  district: string;
  intro: string;
  opener: string;
  note: string | null;
  created_at: string;
}

export interface MyPass {
  id: string;
  kind: 'table' | 'intro';
  title: string;
  code: string | null;
  starts_at: string | null;
  ends_at: string | null;
  with_names: string[];
  /** Set for the host and the guest while the group is down to two. */
  down_to_two?: DownToTwoProps | null;
}

export interface MyBoard {
  hosted: HostedTable[];
  requests: MyRequest[];
  intros: IncomingIntro[];
  passes: MyPass[];
  notifications: Notice[];
  subscription: { status: string; plan: string | null; current_period_end: string | null; cancel_at_period_end: boolean } | null;
  districtAlerts: { city: CitySlug; district: string }[];
}

const EMPTY: MyBoard = { hosted: [], requests: [], intros: [], passes: [], notifications: [], subscription: null, districtAlerts: [] };

export async function getMyBoard(userId: string, userEmail?: string | null): Promise<MyBoard> {
  const db = serviceDb();
  if (!db) return EMPTY;
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  const cleanEmail = userEmail?.trim().toLowerCase() ?? null;

  const [hostedRes, reqRes, introRes, partRes, notifRes, subRes, alertsRes] = await Promise.all([
    db.from('hangout_tables').select('id, code, title, city, event_date, time_slot, status, seats_total, place, ends_at, is_private').eq('host_id', userId).gt('ends_at', since).order('starts_at').limit(20),
    db.from('seat_requests').select('table_id, status').eq('requester_id', userId).order('created_at', { ascending: false }).limit(30),
    db.from('say_hi_intros').select('id, sender_id, opener, note, created_at').eq('recipient_id', userId).eq('status', 'pending').order('created_at', { ascending: false }).limit(30),
    db.from('pass_participants').select('pass_id').eq('user_id', userId).order('joined_at', { ascending: false }).limit(30),
    db.from('notifications').select('id, title, description, link_url, is_read, created_at').eq('user_id', userId).in('type', [...NOTICE_TYPES]).gt('created_at', noticesSince()).order('is_read').order('created_at', { ascending: false }).limit(NOTICE_LIMIT),
    db.from('subscriptions').select('status, plan, current_period_end, cancel_at_period_end').eq('user_id', userId).maybeSingle(),
    cleanEmail
      ? db.from('city_alerts').select('city, district').eq('email', cleanEmail).eq('active', true).not('district', 'is', null).order('created_at', { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  const hostedRows = (hostedRes.data ?? []) as Omit<HostedTable, 'requests' | 'pass_id'>[];
  const reqRows = (reqRes.data ?? []) as { table_id: string; status: string }[];
  const introRows = (introRes.data ?? []) as Omit<IncomingIntro, 'name' | 'district' | 'intro'>[];
  const passIds = ((partRes.data ?? []) as { pass_id: string }[]).map((r) => r.pass_id);

  const hostedIds = hostedRows.map((t) => t.id);
  const [seatReqs, guestTables, passes, peopleOnPasses] = await Promise.all([
    hostedIds.length ? db.from('seat_requests').select('id, table_id, requester_id, status').in('table_id', hostedIds).in('status', ['pending', 'approved']) : Promise.resolve({ data: [] }),
    reqRows.length ? db.from('hangout_tables').select('id, code, title, event_date, time_slot, ends_at').in('id', reqRows.map((r) => r.table_id)) : Promise.resolve({ data: [] }),
    passIds.length ? db.from('table_passes').select('id, kind, table_id, starts_at, ends_at').in('id', passIds) : Promise.resolve({ data: [] }),
    passIds.length ? db.from('pass_participants').select('pass_id, user_id, role, checked_in_at').in('pass_id', passIds) : Promise.resolve({ data: [] }),
  ]);

  const seat = (seatReqs.data ?? []) as { id: string; table_id: string; requester_id: string; status: string }[];
  const passRows = (passes.data ?? []) as { id: string; kind: 'table' | 'intro'; table_id: string | null; starts_at: string | null; ends_at: string | null }[];
  const people = (peopleOnPasses.data ?? []) as { pass_id: string; user_id: string; role: 'host' | 'guest' | 'member'; checked_in_at: string | null }[];
  const gt = (guestTables.data ?? []) as { id: string; code: string; title: string; event_date: string; time_slot: string; ends_at: string }[];

  const nameIds = new Set<string>([...seat.map((s) => s.requester_id), ...introRows.map((i) => i.sender_id), ...people.map((p) => p.user_id)]);
  nameIds.delete(userId);
  const tableIdsForPasses = passRows.map((p) => p.table_id).filter((x): x is string => !!x);
  const [cards, trust, passTables] = await Promise.all([
    nameIds.size ? db.from('intro_cards').select('user_id, display_name, district, intro').in('user_id', [...nameIds]) : Promise.resolve({ data: [] }),
    nameIds.size ? db.from('member_trust').select('user_id, met_irl_count').in('user_id', [...nameIds]) : Promise.resolve({ data: [] }),
    tableIdsForPasses.length ? db.from('hangout_tables').select('id, code, title, city, status, event_date, time_slot, ends_at, dropped_to_two_at').in('id', tableIdsForPasses) : Promise.resolve({ data: [] }),
  ]);
  const card = new Map(((cards.data ?? []) as { user_id: string; display_name: string; district: string; intro: string }[]).map((c) => [c.user_id, c]));
  const met = new Map(((trust.data ?? []) as { user_id: string; met_irl_count: number }[]).map((t) => [t.user_id, t.met_irl_count]));
  const ptab = new Map(((passTables.data ?? []) as { id: string; code: string; title: string; city: CitySlug; status: string; event_date: string; time_slot: TimeSlot; ends_at: string; dropped_to_two_at: string | null }[]).map((t) => [t.id, t]));
  const passByTable = new Map(passRows.filter((p) => p.table_id).map((p) => [p.table_id as string, p.id]));
  const first = (id: string) => card.get(id)?.display_name.split(/\s+/)[0] ?? 'Member';

  const hosted: HostedTable[] = hostedRows.map((t) => ({
    ...t,
    pass_id: passByTable.get(t.id) ?? null,
    requests: seat
      .filter((s) => s.table_id === t.id)
      .map((s) => ({ id: s.id, requester_id: s.requester_id, name: first(s.requester_id), district: card.get(s.requester_id)?.district ?? '', intro: card.get(s.requester_id)?.intro ?? '', met_irl: met.get(s.requester_id) ?? 0, status: s.status })),
  }));

  const requests: MyRequest[] = reqRows
    .map((r) => {
      const t = gt.find((x) => x.id === r.table_id);
      if (!t || Date.parse(t.ends_at) < Date.now() - 7 * 86400000) return null;
      return { table_id: t.id, code: t.code, title: t.title, event_date: t.event_date, time_slot: t.time_slot, status: r.status, pass_id: passByTable.get(t.id) ?? null };
    })
    .filter((x): x is MyRequest => !!x);

  const intros: IncomingIntro[] = introRows
    .filter((i) => card.has(i.sender_id))
    .map((i) => ({ ...i, name: first(i.sender_id), district: card.get(i.sender_id)?.district ?? '', intro: card.get(i.sender_id)?.intro ?? '' }));

  const myPasses: MyPass[] = passRows
    .map((p) => {
      const t = p.table_id ? ptab.get(p.table_id) : null;
      const here = people.filter((x) => x.pass_id === p.id);
      const role = here.find((x) => x.user_id === userId)?.role;
      const other = here.find((x) => x.user_id !== userId);
      return {
        id: p.id,
        kind: p.kind,
        title: t?.title ?? 'Coffee intro',
        code: t?.code ?? null,
        starts_at: p.starts_at,
        ends_at: p.ends_at,
        with_names: here.filter((x) => x.user_id !== userId).map((x) => first(x.user_id)),
        down_to_two:
          t && other && role && role !== 'member' && isDownToTwo({ ...t, starts_at: p.starts_at }, here.length, here.some((x) => x.checked_in_at), new Date())
            ? { tableId: t.id, passId: p.id, role, other: first(other.user_id), city: t.city, date: t.event_date, slot: t.time_slot, title: t.title }
            : null,
      };
    })
    .filter((p) => !p.ends_at || Date.parse(p.ends_at) > Date.now() - 7 * 86400000)
    .sort((a, b) => (a.starts_at ?? '9').localeCompare(b.starts_at ?? '9'));

  return {
    hosted,
    requests,
    intros,
    passes: myPasses,
    notifications: (notifRes.data ?? []) as Notice[],
    subscription: (subRes.data as MyBoard['subscription']) ?? null,
    districtAlerts: ((alertsRes.data ?? []) as { city: CitySlug; district: string | null }[]).filter(
      (a): a is { city: CitySlug; district: string } => typeof a.district === 'string' && a.district.length > 0,
    ),
  };
}
