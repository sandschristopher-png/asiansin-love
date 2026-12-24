/**
 * Birth year only, never a full date. With just a year, the latest one we accept is the year everyone has already turned
 * 18 before January 1: 2007 during 2026. Same rule as latest_birth_year() in 20261223_05_member_checks.sql, which has
 * the final say. The year is private: the server never sends it back to a browser, not even to its owner.
 */
export const EARLIEST_BIRTH_YEAR = 1900;
export const latestBirthYear = (now: Date) => now.getUTCFullYear() - 19;

export const BIRTH_YEAR_INVALID = 'Enter the year you were born, like 1994.';
export const ADULTS_ONLY = 'Meet in Asia is for adults. We only ask for your birth year, so you can join from January of the year after you turn 18.';

export type BirthYearCheck = { ok: true; year: number } | { ok: false; error: string };

export function checkBirthYear(raw: unknown, now: Date): BirthYearCheck {
  const text = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw.trim() : '';
  const year = Number(text);
  if (!/^\d{4}$/.test(text) || year < EARLIEST_BIRTH_YEAR || year > now.getUTCFullYear()) return { ok: false, error: BIRTH_YEAR_INVALID };
  if (year > latestBirthYear(now)) return { ok: false, error: ADULTS_ONLY };
  return { ok: true, year };
}

/** The year typed on /join, kept in this browser until the intro card saves it, so nobody has to type it twice. */
export const BIRTH_YEAR_KEY = 'mia_birth_year';
