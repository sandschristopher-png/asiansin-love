/**
 * The one meetup grid. 1 column on phones, 2 from md. With an odd count that divides by 3 it switches to 3 columns
 * from lg, so a desktop row never ends in an empty slot (3 cards read as one row, not 2 + an orphan).
 */
export function meetupGridClass(count: number): string {
  const base = 'grid grid-cols-1 gap-4 md:grid-cols-2';
  return count % 2 === 1 && count % 3 === 0 ? `${base} lg:grid-cols-3` : base;
}
