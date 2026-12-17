/**
 * Whether local preview data is on. True only when BOARD_PREVIEW_FIXTURES=1, Supabase is NOT configured, and this is not
 * a Vercel production deployment. Any deployment with a real database therefore never shows preview data, and the
 * members-only preview screens (My board, Meetup Pass, Who is around, the admin report queue) can only render on a
 * keyless local or preview build.
 *
 * Kept free of imports so proxy.ts can use it.
 */
export function previewFixturesOn(): boolean {
  return (
    process.env.BOARD_PREVIEW_FIXTURES === '1' &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.VERCEL_ENV !== 'production'
  );
}
