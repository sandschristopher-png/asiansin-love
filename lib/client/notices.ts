import type { AccountBadge } from '@/lib/board/account';
import type { Notice } from '@/lib/board/notices';
import type { ActiveChat } from '@/lib/pass/chats';
import { postJson } from '@/lib/client/api';

/** One copy for the bell, My board and the chat pill, so reading or dismissing in one place shows in the other at once. */
export interface NoticeState {
  notices: readonly Notice[];
  unread: number;
  /** Chats of the member's confirmed meetups that are not over yet, soonest first. */
  chats: readonly ActiveChat[];
  /** Signed-in member badge for the compact desktop account button. */
  me: AccountBadge | null;
  loaded: boolean;
}

const EMPTY: NoticeState = { notices: [], unread: 0, chats: [], me: null, loaded: false };
let state = EMPTY;
let inFlight: Promise<void> | null = null;
let again = false;
const listeners = new Set<() => void>();
const set = (next: NoticeState) => {
  state = next;
  listeners.forEach((l) => l());
};

export const subscribeNotices = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const noticeState = () => state;
export const noticeServerState = () => EMPTY;

/** Calls made while one is running share a single follow-up, so the last change is never missed. */
export function refreshNotices(): Promise<void> {
  if (inFlight) {
    again = true;
    return inFlight;
  }
  inFlight = (async () => {
    do {
      again = false;
      const res = await fetch('/api/notices', { cache: 'no-store', signal: AbortSignal.timeout(8000) }).catch(() => null);
      if (!res?.ok) continue;
      const j = (await res.json().catch(() => null)) as { notices?: Notice[]; unread?: number; chats?: ActiveChat[]; me?: AccountBadge | null } | null;
      if (j?.notices) set({ notices: j.notices, unread: j.unread ?? 0, chats: j.chats ?? [], me: j.me ?? state.me, loaded: true });
    } while (again);
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

export async function readNotice(id: string): Promise<void> {
  if (!state.notices.some((n) => n.id === id && !n.is_read)) return;
  set({ ...state, unread: Math.max(0, state.unread - 1), notices: state.notices.map((n) => (n.id === id ? { ...n, is_read: true } : n)) });
  // keepalive: tapping a notice also leaves the page.
  await fetch('/api/notices', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: [id] }) }).catch(() => {});
}

export async function readAllNotices(): Promise<void> {
  set({ ...state, unread: 0, notices: state.notices.map((n) => ({ ...n, is_read: true })) });
  await postJson('/api/notices', { all: true });
  await refreshNotices();
}

/** This pass, or its chat, is on screen, so every notice that opens it is read. */
export async function readPassNotices(what: 'pass' | 'chat', passId: string): Promise<void> {
  const r = await postJson('/api/notices', { [what]: passId });
  if (r.ok) await refreshNotices();
}

export async function dismissNotice(id: string): Promise<void> {
  const gone = state.notices.find((n) => n.id === id);
  if (!gone) return;
  set({ ...state, unread: Math.max(0, state.unread - (gone.is_read ? 0 : 1)), notices: state.notices.filter((n) => n.id !== id) });
  await postJson('/api/notices', { id }, 'DELETE');
  await refreshNotices();
}
