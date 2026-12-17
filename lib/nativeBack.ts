/**
 * What the Android back button does. No imports, so it is unit-tested (scripts/test-native-gates.mjs).
 *   close_dialog  a sheet or dialog is open: close it first
 *   history_back  on a sub-page with somewhere to go back to
 *   go_home       on a top-level page other than the home board: go home instead of leaving
 *   exit          on the home board, or nowhere to go back to: leave the app
 */
export const ROOT_TABS = ['/', '/cities', '/tables', '/map', '/me'] as const;

export type BackAction = 'close_dialog' | 'history_back' | 'go_home' | 'exit';

export function decideBack(o: { path: string; historyLength: number; dialogOpen: boolean }): BackAction {
  if (o.dialogOpen) return 'close_dialog';
  const here = (o.path || '/').replace(/\/+$/, '') || '/';
  const isRoot = (ROOT_TABS as readonly string[]).includes(here);
  if (!isRoot && o.historyLength > 1) return 'history_back';
  if (isRoot && here !== '/') return 'go_home';
  return 'exit';
}
