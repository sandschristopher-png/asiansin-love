import { useSyncExternalStore } from 'react';

/** The "signed in" marker (lib/supabase/cookies.ts), or a session cookie from before the marker existed. */
const SESSION_COOKIE = /(?:^|;\s*)(?:mia_member|sb-[^=;]+-auth-token(?:\.\d+)?)=/;

export const hasSession = () => SESSION_COOKIE.test(document.cookie);

// Signing in and out both end in a full page load, so there is nothing to listen for.
const subscribe = () => () => {};

/**
 * Whether this browser holds a member session: null in the shared page HTML, then true or false. For choosing which
 * links to show only. Every member page and API route checks the session on the server.
 */
export function useSignedIn(): boolean | null {
  return useSyncExternalStore<boolean | null>(subscribe, hasSession, () => null);
}
