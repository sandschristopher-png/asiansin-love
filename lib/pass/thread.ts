/**
 * What the pass page and the chat drawer show for one pass, for a participant only: names, local times, the phase of the
 * meetup and its messages. Everyone else gets null.
 */
import { serviceDb, sessionDb } from '@/lib/server/clients';
import { chatClosed, loadPass, type PassContext } from '@/lib/pass/server';
import { fmtDate } from '@/lib/board/format';
import { previewFixturesOn } from '@/lib/board/previewFlag';
import { previewPass, type PreviewPass } from '@/lib/board/previewMember';
import { getMarket, isCitySlug, type CitySlug } from '@/lib/markets';

const THREAD_LIMIT = 200;
/** Messages from one person this close together share one time. */
const RUN_MS = 10 * 60_000;

type Cards = PreviewPass['cards'];
export type PassPhase = 'no_plan' | 'before' | 'live' | 'after' | 'closed';

export interface ChatMessage {
  id: string;
  mine: boolean;
  name: string;
  body: string;
  /** Local time in the meetup's city, formatted on the server, on the last message of a run. */
  time: string | null;
  /** The first message of a run from the same person: their name goes above it. */
  first: boolean;
  /** "25 Dec", on the first message of a day. */
  day: string | null;
}

export interface ChatThread {
  kind: PassContext['kind'];
  title: string;
  place: string | null;
  /** "Sun 27 Dec, 12 to 5 PM" */
  when: string | null;
  /** The chat stays readable, with nothing to type in. */
  closed: boolean;
  messages: ChatMessage[];
}

function timeIn(tz: string, iso: string): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true })
    .format(new Date(iso))
    .replace(':00 ', ' ');
}
function dateIn(tz: string, iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

/** "12 PM to 5 PM" reads "12 to 5 PM" when both halves are the same. */
export const shortTimes = (times: string) => times.replace(/ (AM|PM)( to .* \1)$/, '$2');

/** Where the day, the name and the time go: once per day, and once per run of messages from the same person. */
export function groupMessages(rows: readonly { sender_id: string; created_at: string }[], tz: string): Pick<ChatMessage, 'first' | 'day' | 'time'>[] {
  const days = rows.map((r) => dateIn(tz, r.created_at));
  const joined = (i: number) => i > 0 && i < rows.length && rows[i].sender_id === rows[i - 1].sender_id && days[i] === days[i - 1];
  return rows.map((r, i) => {
    const next = joined(i + 1) && Date.parse(rows[i + 1].created_at) - Date.parse(r.created_at) <= RUN_MS;
    return { first: !joined(i), day: days[i] === days[i - 1] ? null : fmtDate(days[i]).slice(4), time: next ? null : timeIn(tz, r.created_at) };
  });
}

/** The pass and its participants' Intro Card names, or null for anyone who is not on it. */
export async function loadPassCards(id: string, userId: string): Promise<{ pass: PassContext; cards: Cards } | null> {
  if (previewFixturesOn()) return previewPass(id, new Date());
  const db = serviceDb();
  const pass = db && (await loadPass(db, id, userId));
  if (!db || !pass) return null;
  const { data } = await db.from('intro_cards').select('user_id, display_name, city').in('user_id', pass.participants.map((p) => p.user_id));
  return { pass, cards: (data ?? []) as Cards };
}

export function passBasics(pass: PassContext, cards: Cards, userId: string, now: number) {
  const myCity = cards.find((c) => c.user_id === userId)?.city;
  const city: CitySlug = isCitySlug(pass.city) ? pass.city : isCitySlug(myCity) ? myCity : 'cebu-city';
  const tz = getMarket(city)?.timeZone ?? 'Asia/Manila';
  const starts = pass.starts_at ? Date.parse(pass.starts_at) : null;
  const ends = pass.ends_at ? Date.parse(pass.ends_at) : null;
  const off = pass.table?.status === 'cancelled' || pass.table?.status === 'hidden';
  const phase: PassPhase = off ? 'closed' : !starts || !ends ? 'no_plan' : now < starts ? 'before' : now <= ends ? 'live' : 'after';
  return {
    city,
    tz,
    ends,
    phase,
    title: pass.table?.title ?? 'Coffee intro',
    window: pass.starts_at && pass.ends_at ? { day: fmtDate(dateIn(tz, pass.starts_at)), times: `${timeIn(tz, pass.starts_at)} to ${timeIn(tz, pass.ends_at)}` } : null,
    first: (uid: string) => cards.find((c) => c.user_id === uid)?.display_name.split(/\s+/)[0] ?? 'Member',
  };
}

export async function loadThread(id: string, userId: string): Promise<ChatThread | null> {
  const loaded = await loadPassCards(id, userId);
  if (!loaded) return null;
  const { pass, cards } = loaded;
  let rows: PreviewPass['notes'] = [];
  if (previewFixturesOn()) rows = previewPass(id, new Date())?.notes ?? [];
  else {
    // With the member's own session: row security shows the thread to people on this pass only, and hides blocked pairs.
    const mine = await sessionDb();
    if (!mine) return null;
    const { data, error } = await mine.from('pass_notes').select('id, sender_id, body, created_at').eq('pass_id', id).eq('status', 'visible').order('created_at', { ascending: false }).limit(THREAD_LIMIT);
    if (error) throw new Error(error.message);
    rows = ((data ?? []) as PreviewPass['notes']).reverse();
  }
  const now = Date.now();
  const b = passBasics(pass, cards, userId, now);
  return {
    kind: pass.kind,
    title: b.title,
    place: pass.place,
    when: b.window && `${b.window.day}, ${shortTimes(b.window.times)}`,
    closed: chatClosed(pass, now),
    messages: groupMessages(rows, b.tz).map((g, i) => ({ id: rows[i].id, mine: rows[i].sender_id === userId, name: b.first(rows[i].sender_id), body: rows[i].body, ...g })),
  };
}

