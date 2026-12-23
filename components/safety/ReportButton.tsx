'use client';

import { useId, useState } from 'react';
import { Flag } from 'lucide-react';
import { postJson } from '@/lib/client/api';

const REASONS = [
  { key: 'scam_or_money', label: 'Asked for money, gifts or crypto' },
  { key: 'off_platform_push', label: 'Pushed to another app' },
  { key: 'harassment', label: 'Harassment or sexual comments' },
  { key: 'fake_or_impersonation', label: 'Fake or impersonation' },
  { key: 'underage', label: 'May be under 18' },
  { key: 'no_show_or_unsafe', label: 'Unsafe meetup' },
  { key: 'other', label: 'Something else' },
] as const;

/**
 * Report an Intro Card, table, pass note or member, with an optional permanent block. Two different reporters hide the
 * item until staff review it.
 */
export function ReportButton({
  kind,
  target,
  memberLabel = 'this member',
  compact = false,
  quiet = false,
  buttonLabel,
  onDone,
}: {
  kind: 'intro_card' | 'table' | 'pass_note' | 'member';
  target: string;
  memberLabel?: string;
  compact?: boolean;
  /** Beside a main action: a muted icon and the word Report. Screen readers still hear who it is about. */
  quiet?: boolean;
  /** Button text. Defaults to "Report <memberLabel>", so a Report button always names who it is about. */
  buttonLabel?: string;
  onDone?: (r: { blocked: boolean }) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>('');
  const [details, setDetails] = useState('');
  const [block, setBlock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!reason) return setMsg('Pick a reason.');
    setBusy(true);
    setMsg(null);
    const r = await postJson('/api/report', { kind, target, reason, details, block });
    setBusy(false);
    if (!r.ok) return setMsg(r.error);
    setDone(true);
    onDone?.({ blocked: block });
  };

  if (done) return <p className="text-xs text-ink-soft" role="status">Thanks. Our team reviews every report.{block ? ` You will not see ${memberLabel} again.` : ''}</p>;

  return (
    <div>
      <button type="button" className={quiet ? 'btn-quiet min-h-[44px] px-2 text-xs font-normal text-muted' : compact ? 'btn-quiet text-xs' : 'btn-quiet'} aria-label={quiet ? `Report ${memberLabel}` : undefined} aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
        <Flag aria-hidden strokeWidth={quiet ? 1.6 : 2} className="h-3.5 w-3.5" />
        {quiet ? 'Report' : buttonLabel ?? `Report ${memberLabel}`}
      </button>
      {open && (
        <div id={id} className="surface motion-drop mt-2 space-y-3 p-4">
          <fieldset className="space-y-1.5">
            <legend className="label">What happened?</legend>
            {REASONS.map((r) => (
              <label key={r.key} className="flex items-center gap-2 text-sm text-ink">
                <input type="radio" name={`${id}-reason`} value={r.key} checked={reason === r.key} onChange={() => setReason(r.key)} className="accent-accent" />
                {r.label}
              </label>
            ))}
          </fieldset>
          <label className="block">
            <span className="label">Details for our team (optional)</span>
            <textarea className="field mt-1 min-h-[72px]" maxLength={300} value={details} onChange={(e) => setDetails(e.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} className="accent-accent" />
            Never show me {memberLabel} again
          </label>
          {msg && <p className="text-sm text-danger" role="alert">{msg}</p>}
          <div className="flex gap-2">
            <button type="button" className="btn-primary" disabled={busy} onClick={submit}>
              {busy ? 'Sending' : 'Send report'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
