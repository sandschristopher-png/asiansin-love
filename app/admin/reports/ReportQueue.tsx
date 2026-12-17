'use client';

import { useState } from 'react';
import { postJson } from '@/lib/client/api';
import { KIND_LABEL, REASON_LABEL, type QueueItem, type ReportAction } from '@/lib/board/reportQueue';

type Filter = 'all' | 'hidden' | 'pending';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All open' },
  { key: 'hidden', label: 'Auto-hidden' },
  { key: 'pending', label: 'Pending' },
];

const DONE: Record<ReportAction, string> = {
  restore: 'Restored and reports dismissed.',
  remove: 'Removed from the board.',
  ban: 'Member banned. Their contacts got the safety notice.',
};

function ago(iso: string, now: number): string {
  const min = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (min < 60) return `${min}m ago`;
  const h = Math.round(min / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

/** The open report queue: one row per reported item, with Restore, Remove and (super admins) Ban. */
export function ReportQueue({ items, canBan, renderedAt, preview }: { items: QueueItem[]; canBan: boolean; renderedAt: number; preview: boolean }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [done, setDone] = useState<Map<string, ReportAction>>(new Map());
  const open = items.filter((i) => !done.has(i.key));
  const counts = { all: open.length, hidden: open.filter((i) => i.hidden).length, pending: open.filter((i) => !i.hidden).length };
  const shown = open.filter((i) => filter === 'all' || (filter === 'hidden' ? i.hidden : !i.hidden));
  const resolved = items.filter((i) => done.has(i.key));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter reports">
        {FILTERS.map((f) => (
          <button key={f.key} type="button" className="chip" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
            {f.label} <span className="mono">{counts[f.key]}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="surface p-5 text-sm text-ink-soft">Nothing waiting here. New reports show up as members file them.</p>
      ) : (
        <ul className="space-y-4">
          {shown.map((item) => (
            <QueueRow key={item.key} item={item} canBan={canBan} now={renderedAt} preview={preview} onDone={(a) => setDone((m) => new Map(m).set(item.key, a))} />
          ))}
        </ul>
      )}

      {resolved.length > 0 && (
        <section className="surface p-4" aria-live="polite">
          <h2 className="text-sm font-semibold text-ink">Resolved this session</h2>
          <ul className="mt-2 space-y-1 text-sm text-ink-soft">
            {resolved.map((i) => (
              <li key={i.key}>
                <span className="font-medium text-ink">{i.preview.title}</span>: {DONE[done.get(i.key)!]}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function QueueRow({ item, canBan, now, preview, onDone }: { item: QueueItem; canBan: boolean; now: number; preview: boolean; onDone: (a: ReportAction) => void }) {
  const [busy, setBusy] = useState<ReportAction | null>(null);
  const [confirmBan, setConfirmBan] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(action: ReportAction) {
    setError(null);
    if (preview) {
      onDone(action);
      return;
    }
    setBusy(action);
    const res = await postJson('/api/admin/content-reports', { kind: item.kind, target: item.target_id, action });
    setBusy(null);
    if (res.ok) onDone(action);
    else setError(res.error);
  }

  return (
    <li className="card overflow-hidden">
      <div className="space-y-3 p-4 md:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="tag">{KIND_LABEL[item.kind]}</span>
          {item.hidden ? <span className="tag tag-danger">Auto-hidden</span> : <span className="tag tag-accent">Still visible</span>}
          <span className="mono ml-auto text-xs text-muted">
            {item.reporters} {item.reporters === 1 ? 'reporter' : 'reporters'} | {ago(item.last_at, now)}
          </span>
        </div>

        <div className="min-w-0">
          <p className="break-words font-semibold text-ink">{item.preview.title}</p>
          {item.preview.meta && <p className="mono mt-0.5 break-words text-xs text-ink-soft">{item.preview.meta}</p>}
          {item.preview.body && <p className="surface mt-2 break-words p-3 text-sm text-ink">{item.preview.body}</p>}
          <p className="mt-2 text-xs text-ink-soft">
            Reported member: <span className="font-semibold text-ink">{item.reported_name}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {item.reasons.map((r) => (
            <span key={r} className="tag">{REASON_LABEL[r] ?? r}</span>
          ))}
        </div>
        {item.details.length > 0 && (
          <ul className="space-y-1 border-l-2 border-hairline-strong pl-3 text-sm text-ink-soft">
            {item.details.map((d, i) => (
              <li key={i} className="break-words">{d}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-hairline bg-mist px-4 py-3 md:px-5">
        <button type="button" className="btn-secondary" disabled={busy !== null} onClick={() => act('restore')}>
          {busy === 'restore' ? 'Restoring' : 'Restore'}
        </button>
        <button type="button" className="btn-secondary" disabled={busy !== null} onClick={() => act('remove')}>
          {busy === 'remove' ? 'Removing' : 'Remove'}
        </button>
        {canBan &&
          (confirmBan ? (
            <>
              <button type="button" className="btn-danger motion-fade" disabled={busy !== null} onClick={() => act('ban')}>
                {busy === 'ban' ? 'Banning' : `Ban ${item.reported_name}`}
              </button>
              <button type="button" className="btn-quiet" disabled={busy !== null} onClick={() => setConfirmBan(false)}>
                Cancel
              </button>
            </>
          ) : (
            <button type="button" className="btn-quiet text-danger" disabled={busy !== null} onClick={() => setConfirmBan(true)}>
              Ban
            </button>
          ))}
        {error && (
          <p className="w-full text-sm text-danger" role="alert">
            {error}
          </p>
        )}
      </div>
    </li>
  );
}
