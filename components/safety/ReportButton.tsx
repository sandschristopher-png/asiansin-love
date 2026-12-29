'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import { useCallback, useId, useState } from 'react';
import { Flag } from 'lucide-react';
import { FieldBubble, useFieldBubble } from '@/components/feedback/FieldBubble';
import { Sheet } from '@/components/feedback/Sheet';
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
  iconOnly = false,
  onDone,
}: {
  kind: 'intro_card' | 'table' | 'pass_note' | 'member';
  target: string;
  memberLabel?: string;
  compact?: boolean;
  /** Beside a main action: a muted icon and the word Report. Screen readers still hear who it is about. */
  quiet?: boolean;
  /** In the chat: only a small flag, which shows on hover, on focus or after tapping the message (.chat-flag). */
  iconOnly?: boolean;
  onDone?: (r: { blocked: boolean }) => void;
}) {
  const id = useId();
  const t = useT();
  // A member's own name is never looked up.
  const who = memberLabel === 'this member' || memberLabel === 'this host' ? t(memberLabel) : memberLabel;
  const reportWho = t('Report {name}', { name: who });
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>('');
  const [details, setDetails] = useState('');
  const [block, setBlock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { nudge, show, clear } = useFieldBubble<'reason'>();
  const close = useCallback(() => setOpen(false), []);

  const submit = async () => {
    if (!reason) return show('reason', t('Pick a reason first'));
    setBusy(true);
    setMsg(null);
    const r = await postJson('/api/report', { kind, target, reason, details, block });
    setBusy(false);
    if (!r.ok) return setMsg(r.error);
    setDone(true);
    onDone?.({ blocked: block });
  };

  if (done) return <p className="text-xs text-ink-soft" role="status"><T>Thanks. Our team reviews every report.</T>{block && <> <T vars={{ name: who }}>{'You will not see {name} again.'}</T></>}</p>;

  return (
    <div>
      <button type="button" className={iconOnly ? 'chat-flag' : quiet ? 'btn-quiet min-h-[44px] px-2 text-xs font-normal text-muted' : compact ? 'btn-quiet text-xs' : 'btn-quiet'} aria-label={quiet || iconOnly ? reportWho : undefined} title={iconOnly ? t('Report') : undefined} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Flag aria-hidden strokeWidth={quiet || iconOnly ? 1.6 : 2} className="h-3.5 w-3.5" />
        {iconOnly ? null : quiet ? t('Report') : reportWho}
      </button>
      <Sheet open={open} onClose={close} label={reportWho}>
        <div className="space-y-4 whitespace-normal text-left">
          <h2 className="text-lg font-semibold">{reportWho}</h2>
          <FieldBubble field="reason" nudge={nudge}>
            <fieldset className="space-y-1.5">
              <legend className="label"><T>What happened?</T></legend>
              {REASONS.map((r) => (
                <label key={r.key} className="flex items-center gap-2 text-sm text-ink">
                  <input type="radio" name={`${id}-reason`} value={r.key} checked={reason === r.key} onChange={() => { setReason(r.key); clear('reason'); }} className="accent-accent" />
                  <T>{r.label}</T>
                </label>
              ))}
            </fieldset>
          </FieldBubble>
          <label className="block">
            <span className="label"><T>Details for our team (optional)</T></span>
            <textarea className="field mt-1 min-h-[72px]" maxLength={300} value={details} onChange={(e) => setDetails(e.target.value)} />
          </label>
          <label className="flex items-center gap-2.5 text-sm text-ink">
            <input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} className="check" />
            <T vars={{ name: who }}>{'Never show me {name} again'}</T>
          </label>
          {msg && <p className="text-sm text-danger" role="alert">{msg}</p>}
          <div className="flex gap-2">
            <button type="button" className="btn-primary" disabled={busy} onClick={submit}>
              <T>{busy ? 'Sending' : 'Send report'}</T>
            </button>
            <button type="button" className="btn-secondary" onClick={close}>
              <T>Cancel</T>
            </button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
