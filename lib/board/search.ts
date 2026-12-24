import type { BoardTable } from '@/lib/board/types';

/** Lowercase, without accents, so "cafe" also finds "café". */
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Meetups whose title or place contains every word of the search. A host's note is private to the people on the meetup
 * and never reaches the public board, so it is not searched.
 */
export function searchMeetups(meetups: BoardTable[], query: string): BoardTable[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return meetups;
  return meetups.filter((t) => {
    const text = plain(`${t.title} ${t.place}`);
    return words.every((w) => text.includes(w));
  });
}
