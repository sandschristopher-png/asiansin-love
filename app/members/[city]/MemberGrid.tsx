'use client';

import { useState } from 'react';
import { FieldBubble, useFieldBubble } from '@/components/feedback/FieldBubble';
import { Turnstile, ensureBotToken } from '@/components/forms/Turnstile';
import { ReportButton } from '@/components/safety/ReportButton';
import { postJson } from '@/lib/client/api';
import { LIMITS, OPENERS, label } from '@/lib/markets';
import { fmtMonth } from '@/lib/board/format';
import type { MemberCard } from '@/lib/board/types';

/** Intro Cards for signed-in members. Say hi = one preset opener + an optional screened note. No thread until accepted. */
export function MemberGrid({ members, me }: { members: MemberCard[]; me: string }) {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const visible = members.filter((m) => !hidden.has(m.user_id));
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {visible.map((m) => (
        <MemberTile key={m.user_id} m={m} self={m.user_id === me} onBlocked={() => setHidden((s) => new Set(s).add(m.user_id))} />
      ))}
    </div>
  );
}

function MemberTile({ m, self, onBlocked }: { m: MemberCard; self: boolean; onBlocked: () => void }) {
  const [open, setOpen] = useState(false);
  const first = m.display_name.split(/\s+/)[0];
  return (
    <article className="card flex flex-col overflow-hidden">
      <div className="flex gap-4 p-4">
        <div className="relative h-20 w-20 flex-none overflow-hidden rounded-full bg-accent-tint">
          {m.photo ? (
            <>
              {/* Signed, short-lived URL to a private bucket: a plain img avoids caching it in the image optimizer. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={m.photo}
                alt={`${first}'s photo`}
                className="h-full w-full object-cover"
                loading="lazy"
                draggable={false}
                data-protect-photo
              />
              <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />
            </>
          ) : (
            <span className="flex h-full w-full items-center justify-center text-2xl font-semibold text-accent" aria-hidden>
              {first.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="min-w-0 space-y-1">
          <h3 className="text-[17px] font-semibold text-ink">{m.display_name}</h3>
          <p className="text-sm text-ink-soft">
            {m.district} | {m.status === 'visiting' ? `Visiting${m.visiting_month ? ` in ${fmtMonth(m.visiting_month)}` : ''}` : 'Living here'}
          </p>
          <p className="num text-xs text-muted">{m.met_irl >= 1 ? `Met IRL: ${m.met_irl}` : 'New member'}</p>
        </div>
      </div>
      <div className="flex-1 space-y-3 px-4 pb-4">
        <p className="text-sm leading-relaxed text-ink">{m.intro}</p>
        <p className="text-[13px] font-medium leading-relaxed text-ink-soft">
          <span className="text-accent-strong">{m.looking_for.map((c) => label.chip(c)).join(' · ')}</span>
          {' · '}
          {m.languages.join(' · ')}
        </p>
      </div>
      <div className="space-y-3 border-t border-hairline/50 px-4 py-3">
        {self ? (
          <p className="text-xs text-muted">This is your card.</p>
        ) : open ? (
          <SayHi to={m.user_id} name={first} onClose={() => setOpen(false)} />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(true)}>Say hi</button>
            <ReportButton kind="intro_card" target={m.user_id} memberLabel={first} quiet onDone={({ blocked }) => blocked && onBlocked()} />
          </div>
        )}
      </div>
    </article>
  );
}

function SayHi({ to, name, onClose }: { to: string; name: string; onClose: () => void }) {
  const [opener, setOpener] = useState<string>(OPENERS[0].key);
  const [note, setNote] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const { nudge, show, clear } = useFieldBubble<'note'>();

  const send = async () => {
    setBusy(true);
    setError(null);
    const activeToken = await ensureBotToken(token);
    if (!activeToken) {
      setBusy(false);
      return setError('Please complete the bot check.');
    }
    const r = await postJson('/api/say-hi', { recipient: to, opener, note, turnstile: activeToken });
    setBusy(false);
    if (!r.ok) {
      if (r.field === 'note') show('note', r.error);
      else setError(r.code === 'INTRO_CARD_REQUIRED' ? 'Post your intro card on My board first.' : r.error);
      setToken(null);
      setTsKey((k) => k + 1);
      return;
    }
    setSent(true);
  };

  if (sent) return <p className="text-sm text-ink" role="status">Hello sent. If {name} accepts, you both get a meetup pass to pick a public place.</p>;

  return (
    <div className="space-y-3">
      <fieldset className="space-y-1.5">
        <legend className="label">Say hi to {name}</legend>
        {OPENERS.map((o) => (
          <label key={o.key} className="flex items-center gap-2 text-sm text-ink">
            <input type="radio" name={`opener-${to}`} checked={opener === o.key} onChange={() => setOpener(o.key)} className="accent-accent" />
            {o.label}
          </label>
        ))}
      </fieldset>
      <FieldBubble field="note" nudge={nudge}>
        <label className="block">
          <span className="label">Add a short note (optional)</span>
          <textarea className="field min-h-[64px]" maxLength={LIMITS.sayHiNote} value={note} onChange={(e) => { setNote(e.target.value); clear('note'); }} />
          <span className="hint num">{note.length}/{LIMITS.sayHiNote}</span>
        </label>
      </FieldBubble>
      <Turnstile key={tsKey} onToken={setToken} />
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <div className="flex gap-2">
        <button type="button" className="btn-primary" disabled={busy} onClick={send}>{busy ? 'Sending' : 'Send hello'}</button>
        <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
      </div>
      <p className="hint">3 hellos a day. Links, handles and contact details are blocked.</p>
    </div>
  );
}
