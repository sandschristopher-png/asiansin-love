/** Runs once when a server starts. A missing check-in secret shows in the log at deploy time, not first at a meetup. The rest of the site stays up. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NODE_ENV !== 'production') return;
  const { passSecret } = await import('@/lib/pass/token');
  try {
    passSecret();
  } catch {
    // passSecret has already logged what is wrong.
  }
}
