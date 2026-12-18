/**
 * Meetup boards are open ledger lists: one column of rows on the section surface, each divided by one bottom hairline.
 *   balancedCount trims a teaser list (the homepage) to 1, 2, 3, 4 or 6 so it stays short and even.
 *   MEETUP_LIST is the list class every board uses.
 */
export function balancedCount(n: number): number {
  if (n >= 6) return 6;
  if (n === 5) return 4;
  return n;
}

export const MEETUP_LIST = 'grid grid-cols-1';
