import { useSyncExternalStore } from 'react';
import { playChime, tapFeedback } from '@/lib/client/chime';
import { chatPassId, type Notice } from '@/lib/board/notices';

/** The newest message, shown on the pill for a moment. */
export interface ChatPreview {
  id: string;
  passId: string;
  text: string;
}

/** Which pass has its chat open, if any. One sheet for the whole site (components/chat/ChatHost.tsx). */
let openPass: string | null = null;
let lastPass: string | null = null;
let preview: ChatPreview | null = null;
let previewTimer: ReturnType<typeof setTimeout> | undefined;
const PREVIEW_MS = 4000;
const listeners = new Set<() => void>();
const arrivals = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const emit = () => listeners.forEach((l) => l());

export const openChatId = () => openPass;
export const useOpenChat = () => useSyncExternalStore(subscribe, openChatId, () => null);

export function openChat(passId: string): void {
  if (openPass === null) tapFeedback();
  openPass = lastPass = passId;
  preview = null;
  emit();
}
export function closeChat(): void {
  openPass = null;
  emit();
}
export const lastChatId = () => lastPass;

/** A message from someone else while no chat is open: the pill shows it, with a soft chime. */
export function showChatPreview(p: ChatPreview): void {
  if (preview?.id === p.id) return;
  preview = p;
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    preview = null;
    emit();
  }, PREVIEW_MS);
  playChime();
  emit();
}
export const useChatPreview = () => useSyncExternalStore(subscribe, () => preview, () => null);

/** A live alert says the open chat has a new message. */
export const chatArrived = () => arrivals.forEach((l) => l());
export const onChatArrived = (l: () => void) => {
  arrivals.add(l);
  return () => void arrivals.delete(l);
};

/** Messages waiting in one chat. A busy chat keeps a single notice, which carries its count. */
export const chatUnread = (notices: readonly Notice[], passId: string) =>
  notices.reduce((n, x) => (!x.is_read && chatPassId(x.link_url) === passId ? n + (x.chat_unread || 1) : n), 0);
