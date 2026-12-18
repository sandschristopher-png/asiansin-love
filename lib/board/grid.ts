/**
 * Balanced meetup grids: never a lone orphan card in a row.
 *   balancedCount trims a list to 1, 2, 3, 4 or 6 (5 becomes 4, 7+ becomes 6) for teaser boards like the homepage.
 *   meetupGridClass picks columns that divide the count: 3 sit in one row of three on wide screens and stack below
 *   that; 6 make 2 by 3 or 3 by 2; 1 stays one comfortable card. Full boards with other counts use two columns.
 */
export function balancedCount(n: number): number {
  if (n >= 6) return 6;
  if (n === 5) return 4;
  return n;
}

export function meetupGridClass(count: number): string {
  const base = 'grid grid-cols-1 gap-6';
  if (count === 1) return `${base} max-w-[560px]`;
  if (count === 3) return `${base} lg:grid-cols-3`;
  if (count % 6 === 0) return `${base} md:grid-cols-2 lg:grid-cols-3`;
  return `${base} md:grid-cols-2`;
}
