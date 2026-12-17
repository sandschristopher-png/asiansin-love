/** Email sign-in codes: Supabase sends 6 digits by default (the project can raise it to 10). Spaces and dashes typed or
 * pasted between digit groups are ignored. */
export function normalizeEmailCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/[\s-]/g, '');
  return /^\d{6,10}$/.test(digits) ? digits : null;
}

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : null;
}
