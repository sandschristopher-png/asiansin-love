import { useSyncExternalStore } from 'react';

/** Sound and touch for the chat. Everything here is optional: a browser that cannot or will not do it stays quiet. */
const MUTED_KEY = 'mia_chat_muted';
const PLAYED_KEY = 'mia_chat_chimed';
const COOLDOWN_MS = 4000;
const LENGTH_S = 0.15;
const VOLUME = 0.25;

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage is off (private browsing): the choice lasts until the page is closed.
  }
};

let muted: boolean | null = null;
const listeners = new Set<() => void>();
const isMuted = () => (muted ??= read(MUTED_KEY) === '1');
const subscribe = (l: () => void) => {
  // Muting in one tab mutes the others.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== MUTED_KEY) return;
    muted = e.newValue === '1';
    l();
  };
  listeners.add(l);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
};
export const useChatMuted = () => useSyncExternalStore(subscribe, isMuted, () => false);
export function setChatMuted(next: boolean): void {
  muted = next;
  write(MUTED_KEY, next ? '1' : '0');
  listeners.forEach((l) => l());
}

let audio: AudioContext | null = null;
let lastPlayed = 0;

/** Browsers only allow sound after a tap or a key press, so the first one gets it ready. Call once; returns the undo. */
export function readyChime(): () => void {
  const wake = () => {
    try {
      audio ??= new AudioContext();
      if (audio.state !== 'running') audio.resume().catch(() => {});
    } catch {
      // No Web Audio here.
    }
  };
  window.addEventListener('pointerup', wake, { passive: true });
  window.addEventListener('keydown', wake);
  return () => {
    window.removeEventListener('pointerup', wake);
    window.removeEventListener('keydown', wake);
  };
}

/** One soft water drop, at most every 4 seconds across all open tabs. Silent when muted or before the first tap. */
export function playChime(): void {
  try {
    if (isMuted() || audio?.state !== 'running') return;
    const now = Date.now();
    if (Math.abs(now - Math.max(lastPlayed, Number(read(PLAYED_KEY)) || 0)) < COOLDOWN_MS) return;
    lastPlayed = now;
    write(PLAYED_KEY, String(now));

    const t = audio.currentTime;
    const tone = audio.createOscillator();
    const level = audio.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(420, t);
    tone.frequency.exponentialRampToValueAtTime(880, t + LENGTH_S * 0.6);
    level.gain.setValueAtTime(0.0001, t);
    level.gain.exponentialRampToValueAtTime(VOLUME, t + 0.012);
    level.gain.exponentialRampToValueAtTime(0.0001, t + LENGTH_S);
    tone.connect(level).connect(audio.destination);
    tone.start(t);
    tone.stop(t + LENGTH_S);
  } catch {
    // Sound is never worth an error.
  }
}

/** A light tap on phones that can. Never for incoming messages. */
export function tapFeedback(): void {
  try {
    navigator.vibrate?.(10);
  } catch {
    // Not supported or not allowed.
  }
}
