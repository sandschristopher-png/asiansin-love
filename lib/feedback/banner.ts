/** The queue behind the one top banner (components/feedback/TopBanner.tsx). Call `showBanner` from any client component. */
export interface Banner {
  /** The same id never shows twice in a row (a Realtime event can arrive again after a reconnect). */
  id: string;
  title: string;
  /** With a preview or a link this is a live card; with only a title it is a compact confirmation. */
  preview?: string;
  href?: string;
  photo?: string | null;
  icon?: 'seat' | 'approved' | 'note' | 'card' | 'moved' | 'cancelled' | 'hello' | 'update';
}

const MAX_WAITING = 4;
let queue: readonly Banner[] = [];
let count = 0;
const recent: string[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function showBanner(b: Omit<Banner, 'id'> & { id?: string }): void {
  const id = b.id ?? `b${++count}`;
  if (recent.includes(id)) return;
  recent.push(id);
  if (recent.length > 30) recent.shift();
  queue = [...queue, { ...b, id }].slice(-MAX_WAITING);
  emit();
}

export function dismissBanner(id: string): void {
  if (!queue.some((b) => b.id === id)) return;
  queue = queue.filter((b) => b.id !== id);
  emit();
}

export const subscribeBanner = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const bannerQueue = () => queue;
const EMPTY: readonly Banner[] = [];
export const bannerServerQueue = () => EMPTY;
