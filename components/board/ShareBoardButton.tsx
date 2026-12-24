'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Sheet } from '@/components/feedback/Sheet';

type ChannelKey = 'telegram' | 'facebook' | 'messenger' | 'whatsapp' | 'viber';

const CHANNEL_LABELS: Record<ChannelKey, string> = {
  telegram: 'Telegram',
  facebook: 'Facebook',
  messenger: 'Messenger',
  whatsapp: 'WhatsApp',
  viber: 'Viber',
};

/** Official brand SVG glyphs in the site accent (ink on hover) with balanced editorial weight. */
function ChannelIcon({ kind }: { kind: ChannelKey | 'copy' | 'copied' }) {
  const cls = 'h-4 w-4 flex-none text-accent transition-colors group-hover:text-ink';
  if (kind === 'facebook') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M14.2 13.5h2.45l.95-3.8H14.2V7.75c0-1.02.32-1.85 1.92-1.85h1.58V2.54c-.34-.05-1.38-.14-2.62-.14-2.77 0-4.58 1.66-4.58 4.74v2.56H7.6v3.8h2.9v8.1h3.7v-8.1z" />
      </svg>
    );
  }
  if (kind === 'messenger') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.25c-5.48 0-9.75 4-9.75 9.38 0 2.81 1.17 5.25 3.07 6.97.16.14.25.34.26.55l.05 1.72c.02.55.59.91 1.09.69l1.93-.85c.16-.08.35-.1.53-.05.88.24 1.81.37 2.82.37 5.48 0 9.75-4 9.75-9.4S17.48 2.25 12 2.25zm0 17.06c-.85 0-1.69-.12-2.47-.34a1.55 1.55 0 00-1.09.1l-1.32.58-.03-1.08a1.55 1.55 0 00-.51-1.1c-1.6-1.45-2.53-3.51-2.53-5.84 0-4.47 3.48-7.65 7.95-7.65s7.95 3.18 7.95 7.65-3.48 7.68-7.95 7.68zm4.45-9.95l-2.85 3.01a.52.52 0 01-.71.03l-2.08-1.56a1.3 1.3 0 00-1.88.35L6.27 15.4c-.29.45.26.95.68.63l2.85-3.01a.52.52 0 01.71-.03l2.08 1.56c.6.45 1.46.3 1.88-.35l2.66-4.21c.29-.45-.26-.95-.68-.63z" />
      </svg>
    );
  }
  if (kind === 'telegram') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M20.72 4.63L3.16 11.4c-1.15.46-1.14 1.11-.21 1.4l4.51 1.41 10.43-6.58c.49-.3.95-.14.57.2l-8.45 7.63-.31 4.58c.46 0 .66-.21.92-.46l2.2-2.14 4.58 3.38c.84.47 1.45.23 1.66-.78l3-14.12c.31-1.23-.47-1.79-1.34-1.29z" />
      </svg>
    );
  }
  if (kind === 'whatsapp') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M17.3 14.32c-.28-.14-1.68-.83-1.94-.92-.26-.1-.45-.14-.64.14-.19.29-.73.92-.9 1.11-.16.19-.34.21-.62.07-.29-.14-1.21-.45-2.3-1.42-.85-.75-1.42-1.69-1.59-1.98-.17-.29-.02-.44.12-.58.13-.13.29-.34.43-.5.14-.17.19-.29.28-.48.1-.19.05-.36-.02-.5-.07-.14-.64-1.55-.88-2.12-.23-.56-.47-.48-.64-.49h-.55c-.19 0-.5.07-.76.36-.26.29-1 1-1 2.4s1.02 2.76 1.17 2.95c.14.19 2.02 3.08 4.89 4.32.68.3 1.21.47 1.63.61.69.21 1.31.18 1.8.11.55-.08 1.68-.68 1.92-1.35.23-.67.23-1.24.16-1.35-.07-.12-.26-.19-.55-.34zM12.04 2.25c-5.32 0-9.65 4.33-9.65 9.65 0 1.7.45 3.36 1.29 4.82L2.3 21.75l5.13-1.34a9.61 9.61 0 004.61 1.18c5.32 0 9.65-4.33 9.65-9.65 0-2.58-1-5-2.83-6.83a9.58 9.58 0 00-6.82-2.86zm0 17.68c-1.44 0-2.85-.39-4.09-1.12l-.29-.17-3.04.8.81-2.96-.19-.3a7.98 7.98 0 01-1.23-4.27c0-4.42 3.6-8.02 8.03-8.02 2.14 0 4.16.84 5.67 2.35a7.97 7.97 0 012.35 5.68c0 4.42-3.6 8.01-8.02 8.01z" />
      </svg>
    );
  }
  if (kind === 'viber') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.35c-5.38 0-9.4 3.55-9.4 8.78 0 2.58 1.07 4.82 2.9 6.32v3.2c0 .48.55.75.93.45l2.7-2.12c.91.22 1.88.34 2.87.34 5.38 0 9.4-3.56 9.4-8.79 0-5.22-4.02-8.18-9.4-8.18zm0 15.27c-.93 0-1.84-.12-2.68-.36a1.1 1.1 0 00-.98.19l-1.56 1.22v-1.76c0-.37-.17-.71-.46-.94-1.5-1.18-2.32-2.89-2.32-4.84 0-4.27 3.27-7.08 7.7-7.08s7.7 2.41 7.7 6.48c0 4.28-3.27 7.09-7.4 7.09zm4.18-4.27c-.35-.29-1.3-.87-1.66-1.01-.36-.14-.62-.12-.85.19-.22.3-.57.73-.72.87-.15.14-.31.17-.57.05a6.9 6.9 0 01-2.05-1.27 7.6 7.6 0 01-1.41-1.75c-.14-.26-.02-.4.12-.54.12-.12.27-.3.4-.46.13-.15.18-.26.27-.44.09-.18.04-.33-.02-.47-.06-.13-.58-1.42-.8-1.94-.2-.5-.42-.43-.58-.44h-.5c-.18 0-.46.06-.7.33-.24.26-.91.9-.91 2.18s.93 2.52 1.07 2.7c.13.18 1.84 2.81 4.46 3.94 1.65.72 2.31.78 3.13.65.51-.08 1.54-.63 1.75-1.24.22-.61.22-1.13.15-1.24-.06-.11-.24-.18-.58-.41zm-3.68-7.48a.52.52 0 000 1.04c2.12 0 3.84 1.72 3.84 3.84a.52.52 0 101.04 0 4.89 4.89 0 00-4.88-4.88zm0 1.92a.52.52 0 000 1.04c1.06 0 1.92.86 1.92 1.92a.52.52 0 101.04 0 2.96 2.96 0 00-2.96-2.96z" />
      </svg>
    );
  }
  if (kind === 'copied') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    );
  }
  return (
    <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </svg>
  );
}

/** Cambodia leads with Telegram, Facebook, and WhatsApp; Philippines leads with Facebook, Messenger, WhatsApp, and Viber. */
function channelOrder(city?: string | null): ChannelKey[] {
  if (city === 'phnom-penh') {
    return ['telegram', 'facebook', 'whatsapp', 'messenger', 'viber'];
  }
  return ['facebook', 'messenger', 'whatsapp', 'viber', 'telegram'];
}

function useHasNativeShare(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => typeof navigator !== 'undefined' && typeof navigator.share === 'function',
    () => false,
  );
}

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const el = document.createElement('textarea');
      el.value = value;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function openPopup(href: string) {
  window.open(href, '_blank', 'noopener,noreferrer');
}

async function triggerChannel(channel: ChannelKey, url: string, text: string, onNote: (msg: string) => void) {
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);
  const combined = encodeURIComponent(`${text} ${url}`);

  if (channel === 'facebook') {
    openPopup(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`);
    return;
  }
  if (channel === 'telegram') {
    openPopup(`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`);
    return;
  }
  if (channel === 'whatsapp') {
    openPopup(`https://wa.me/?text=${combined}`);
    return;
  }
  if (channel === 'messenger') {
    if (isMobileDevice()) {
      window.location.href = `fb-messenger://share/?link=${encodedUrl}`;
      return;
    }
    const copied = await copyText(url);
    openPopup('https://www.messenger.com/');
    onNote(copied ? 'Link copied. Paste it into Messenger.' : 'Opened Messenger.');
    return;
  }
  if (channel === 'viber') {
    if (!isMobileDevice()) {
      await copyText(url);
    }
    window.location.href = `viber://forward?text=${combined}`;
    if (!isMobileDevice()) {
      onNote('Opening Viber (link also copied).');
    }
  }
}

const ITEM_BTN =
  'group inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-[8px] bg-accent-tint px-3 py-2 text-left text-[13px] font-semibold text-ink transition-colors hover:bg-button-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';

/**
 * Board share menu for /, /cities, /cities/[slug], and /meetups: official branded icons for the top apps in the
 * Philippines and Cambodia (Facebook, Messenger, Telegram, WhatsApp, Viber, Copy link, native OS share) plus the board PNG card.
 */
export function ShareBoardButton({
  city,
  cityName,
  label = "Share this week's board",
  pathOverride,
}: {
  city: string | null;
  cityName: string | null;
  label?: string;
  pathOverride?: string;
}) {
  const [open, setOpen] = useState(false);
  /** Phones get a bottom sheet, wider screens a menu under the button. Decided when it opens. */
  const [asSheet, setAsSheet] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [alignRight, setAlignRight] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const hasNativeShare = useHasNativeShare();
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const getShareTarget = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://meetin.asia';
    const url = pathOverride ? `${origin}${pathOverride}` : city ? `${origin}/cities/${city}` : `${origin}/meetups`;
    const title = cityName ? `Open meetups in ${cityName} | Meet in Asia` : 'Open meetups | Meet in Asia';
    const text = cityName
      ? `Open public meetups in ${cityName} on Meet in Asia:`
      : 'Open public meetups in Metro Manila, Cebu City, Phnom Penh, and Bangkok on Meet in Asia:';
    return { url, title, text };
  };

  const shareCardImage = async () => {
    if (!city || !cityName) return;
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch(`/board/${city}/image`);
      if (!res.ok) throw new Error('image');
      const blob = await res.blob();
      const file = new File([blob], `meetin-asia-${city}-board.png`, { type: 'image/png' });
      const { url } = getShareTarget();
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.share && nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: `${cityName} board`, text: `Open meetups in ${cityName}: ${url}` });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        setNote('Board card downloaded.');
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setNote('Could not make the card. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const nativeShare = async () => {
    const { url, title, text } = getShareTarget();
    try {
      await navigator.share({ title, text, url });
    } catch {
      // User cancelled native share sheet.
    }
  };

  const copyLink = async () => {
    const { url } = getShareTarget();
    const ok = await copyText(url);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
    setNote(ok ? 'Link copied.' : 'Could not copy link.');
  };

  const channels = channelOrder(city);

  const menu = (
    <>
      <p className="mb-2 text-xs font-semibold text-ink">
        {cityName ? `Share ${cityName} board` : 'Share open meetups'}
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {channels.map((ch) => (
          <button
            key={ch}
            type="button"
            className={ITEM_BTN}
            onClick={() => {
              const { url, text } = getShareTarget();
              void triggerChannel(ch, url, text, setNote);
            }}
          >
            <ChannelIcon kind={ch} />
            <span className="truncate">{CHANNEL_LABELS[ch]}</span>
          </button>
        ))}
        <button type="button" className={ITEM_BTN} onClick={copyLink}>
          <ChannelIcon kind={copied ? 'copied' : 'copy'} />
          <span className="truncate">{copied ? 'Copied' : 'Copy link'}</span>
        </button>
      </div>
      {(city || hasNativeShare) && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-hairline/50 pt-2">
          {city && cityName && (
            <button type="button" onClick={shareCardImage} disabled={busy} className="btn-quiet text-xs">
              {busy ? 'Making card' : 'Save board image'}
            </button>
          )}
          {hasNativeShare && (
            <button type="button" onClick={nativeShare} className="btn-quiet text-xs">
              More apps
            </button>
          )}
        </div>
      )}
      {note && (
        <p role="status" className="mt-2 text-xs text-accent-strong">
          {note}
        </p>
      )}
    </>
  );

  return (
    <div
      ref={wrapRef}
      className="relative inline-block"
      onBlur={(e) => {
        // Keyboard focus moving on (for example to the Time filter) closes this menu, so only one is ever open.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        onClick={() => {
          if (!open && wrapRef.current && typeof window !== 'undefined') {
            const rect = wrapRef.current.getBoundingClientRect();
            // Open inward from the right half of the page, so the menu stays inside the content column.
            setAsSheet(window.innerWidth < 640);
            setAlignRight(rect.left + rect.width / 2 > window.innerWidth / 2 && rect.right >= 292);
          }
          setOpen((v) => !v);
          setNote(null);
        }}
        aria-expanded={open}
        className="btn-secondary"
      >
        {label}
      </button>
      <Sheet open={open && asSheet} onClose={close} label="Share">
        {menu}
      </Sheet>
      {open && !asSheet && (
        <div
          className={`motion-scale absolute z-30 mt-2 w-[min(284px,calc(100vw-2.5rem))] rounded-[8px] border border-sage-line bg-white p-3 ${
            alignRight ? 'right-0 origin-top-right' : 'left-0 origin-top-left'
          }`}
        >
          {menu}
        </div>
      )}
    </div>
  );
}

/** Inline social share card with official branded icons for an individual meetup page (/meetups/[id]). */
export function ShareMeetupPanel({
  meetupId,
  title,
  place,
  city,
  cityLabel,
  when,
}: {
  meetupId: string;
  title: string;
  place: string;
  city: string;
  cityLabel: string;
  when: string;
}) {
  const [note, setNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const hasNativeShare = useHasNativeShare();

  const getTarget = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://meetin.asia';
    const url = `${origin}/meetups/${meetupId}`;
    const text = `${title} at ${place} (${cityLabel}, ${when}):`;
    return { url, text };
  };

  const channels = channelOrder(city);

  return (
    <div className="card space-y-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink">Share this meetup</p>
        {hasNativeShare && (
          <button
            type="button"
            className="btn-quiet text-xs"
            onClick={async () => {
              const { url, text } = getTarget();
              try {
                await navigator.share({ title, text, url });
              } catch {
                // Cancelled
              }
            }}
          >
            More apps
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {channels.map((ch) => (
          <button
            key={ch}
            type="button"
            className={ITEM_BTN}
            onClick={() => {
              const { url, text } = getTarget();
              void triggerChannel(ch, url, text, setNote);
            }}
          >
            <ChannelIcon kind={ch} />
            <span className="truncate">{CHANNEL_LABELS[ch]}</span>
          </button>
        ))}
        <button
          type="button"
          className={ITEM_BTN}
          onClick={async () => {
            const { url } = getTarget();
            const ok = await copyText(url);
            if (ok) {
              setCopied(true);
              setTimeout(() => setCopied(false), 2200);
            }
            setNote(ok ? 'Link copied.' : 'Could not copy link.');
          }}
        >
          <ChannelIcon kind={copied ? 'copied' : 'copy'} />
          <span className="truncate">{copied ? 'Copied' : 'Copy link'}</span>
        </button>
      </div>
      {note && (
        <p role="status" className="text-xs text-accent-strong">
          {note}
        </p>
      )}
    </div>
  );
}
