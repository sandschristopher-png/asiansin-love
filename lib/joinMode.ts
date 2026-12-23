/** The one auth page, /join, reads as "Join the board" by default and "Sign in" with ?mode=signin. */
export type JoinMode = 'join' | 'signin';

export const joinMode = (raw: unknown): JoinMode => (raw === 'signin' ? 'signin' : 'join');

export function joinHref(mode: JoinMode, returnTo: string | null, error?: string): string {
  const q = new URLSearchParams();
  if (mode === 'signin') q.set('mode', mode);
  if (error) q.set('error', error);
  if (returnTo) q.set('returnTo', returnTo);
  const s = q.toString();
  return s ? `/join?${s}` : '/join';
}
