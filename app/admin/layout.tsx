import { notFound } from 'next/navigation';
import { getAdminContext } from '@/lib/adminAuth';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { previewFixturesOn } from '@/lib/board/previewFlag';

export const dynamic = 'force-dynamic';

/**
 * Admin Console gate. Anyone who is not staff (moderator / super_admin) - including signed-out
 * visitors - gets the ordinary 404 page, so the console's existence is never disclosed.
 * Every /api/admin/* route re-checks the role server-side.
 * The role is read from profiles on every request (force-dynamic), never from the session.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Local preview with BOARD_PREVIEW_FIXTURES=1 and no database: render the console shell with sample data. Never on a
  // deployment with Supabase configured (lib/board/previewFlag.ts).
  const admin = previewFixturesOn() ? { name: 'Preview' } : await getAdminContext();
  if (!admin) notFound();

  return (
    <div className="flex flex-1 flex-col bg-white text-ink">
      <AdminHeader name={admin.name} />
      <div className="flex-1 bg-white px-4 py-6 pb-16 md:px-6">{children}</div>
    </div>
  );
}
