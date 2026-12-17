import type { Metadata } from 'next';
import { getAdminContext, getServiceRoleClient } from '@/lib/adminAuth';
import { loadReportQueue, previewReportQueue } from '@/lib/board/reportQueue';
import { previewFixturesOn } from '@/lib/board/previewFlag';
import { ReportQueue } from './ReportQueue';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Report queue', robots: { index: false, follow: false } };

/**
 * Board report queue (content_reports). app/admin/layout.tsx already 404s anyone who is not staff; the page re-reads the
 * role only to decide whether the Ban action is offered (super admins). Every action is re-checked by
 * /api/admin/content-reports.
 */
export default async function ReportQueuePage() {
  const preview = previewFixturesOn();
  const admin = preview ? { role: 'super_admin' as const } : await getAdminContext();
  const items = preview ? previewReportQueue(new Date()) : await loadReportQueue(getServiceRoleClient());
  const hidden = items.filter((i) => i.hidden).length;

  return (
    <div className="mx-auto max-w-[880px] space-y-6 py-2">
      <header className="space-y-2">
        <p className="mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-strong">Admin | Board reports</p>
        <h1 className="text-[26px] font-bold tracking-[-0.02em]">Report queue</h1>
        <p className="max-w-[640px] text-sm text-ink-soft">
          <span className="mono font-semibold text-ink">{items.length}</span> open, <span className="mono font-semibold text-ink">{hidden}</span> auto-hidden
          after two different members reported them. Restore puts an item back and dismisses its reports. Remove keeps it off the
          board. Ban removes the member and sends a safety notice to everyone they met here.
        </p>
      </header>
      <ReportQueue items={items} canBan={admin?.role === 'super_admin'} renderedAt={new Date().getTime()} preview={preview} />
    </div>
  );
}
