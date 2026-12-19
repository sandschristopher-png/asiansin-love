'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

type ChannelKey = 'telegram' | 'facebook' | 'messenger' | 'whatsapp' | 'viber';

const CHANNEL_LABELS: Record<ChannelKey, string> = {
  telegram: 'Telegram',
  facebook: 'Facebook',
  messenger: 'Messenger',
  whatsapp: 'WhatsApp',
  viber: 'Viber',
};

/** Official brand SVG icons (solid fills only, zero gradients) plus clipboard copy / check icons. */
function ChannelIcon({ kind }: { kind: ChannelKey | 'copy' | 'copied' }) {
  if (kind === 'facebook') {
    return (
      <svg className="h-4 w-4 flex-none" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="11" fill="#1877F2" />
        <path
          fill="#FFFFFF"
          d="M15.12 15.2l.44-2.88h-2.76v-1.87c0-.79.39-1.56 1.63-1.56h1.26V6.44s-1.14-.2-2.24-.2c-2.28 0-3.77 1.38-3.77 3.89v2.19H7.14v2.88h2.54v6.97a10.1 10.1 0 003.12 0V15.2h2.32z"
        />
      </svg>
    );
  }
  if (kind === 'messenger') {
    return (
      <svg className="h-4 w-4 flex-none" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#0084FF"
          d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.2 5.42 3.15 7.2.16.14.26.35.27.57l.05 1.78c.02.57.61.94 1.13.71l1.99-.88c.17-.08.36-.1.55-.05.9.25 1.86.38 2.86.38 5.64 0 10-4.13 10-9.71S17.64 2 12 2z"
        />
        <path
          fill="#FFFFFF"
          d="M6.3 14.54l2.94-4.66c.47-.74 1.47-.93 2.17-.4l2.33 1.75a.6.6 0 00.72 0l3.15-2.39c.42-.32.97.18.69.63l-2.94 4.66c-.47.74-1.47.93-2.17.4l-2.33-1.75a.6.6 0 00-.72 0l-3.15 2.39c-.42.32-.97-.18-.69-.63z"
        />
      </svg>
    );
  }
  if (kind === 'telegram') {
    return (
      <svg className="h-4 w-4 flex-none" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="11" fill="#26A5E4" />
        <path
          fill="#FFFFFF"
          d="M16.95 7.62l-1.84 8.69c-.14.62-.5.77-1.02.48l-2.82-2.08-1.36 1.31c-.15.15-.28.28-.57.28l.2-2.87 5.23-4.72c.23-.2-.05-.31-.35-.11L7.97 12.66l-2.78-.87c-.6-.19-.62-.6.13-.89l10.86-4.19c.5-.18.94.12.77.91z"
        />
      </svg>
    );
  }
  if (kind === 'whatsapp') {
    return (
      <svg className="h-4 w-4 flex-none" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#25D366"
          d="M12.04 2C6.55 2 2.1 6.45 2.1 11.94c0 1.75.46 3.46 1.33 4.97L2 22l5.23-1.37a9.9 9.9 0 004.81 1.23h.01c5.49 0 9.95-4.45 9.95-9.94A9.94 9.94 0 0012.04 2z"
        />
        <path
          fill="#FFFFFF"
          d="M17.46 14.38c-.29-.15-1.74-.86-2.01-.96-.27-.1-.47-.15-.66.15-.2.3-.76.96-.93 1.15-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.65-2.05-.17-.3-.02-.46.13-.6.13-.13.3-.35.44-.52.15-.17.2-.3.3-.49.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.47s1.06 2.86 1.21 3.06c.15.2 2.09 3.19 5.06 4.47.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.74-.71 1.99-1.4.24-.69.24-1.28.17-1.4-.07-.13-.27-.2-.57-.35z"
        />
      </svg>
    );
  }
  if (kind === 'viber') {
    return (
      <svg className="h-4 w-4 flex-none" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="6" fill="#7360F2" />
        <path
          fill="#FFFFFF"
          d="M16.65 14.38c-.39-.32-1.46-.97-1.85-1.13-.4-.16-.69-.13-.95.21-.25.33-.64.81-.8.97-.17.16-.34.19-.64.05a7.7 7.7 0 01-2.29-1.41 8.47 8.47 0 01-1.57-1.95c-.16-.29-.02-.45.13-.6.13-.13.3-.34.44-.51.15-.17.2-.29.3-.49.1-.2.05-.37-.02-.52-.07-.15-.65-1.58-.89-2.16-.23-.56-.47-.48-.65-.49h-.55c-.2 0-.51.07-.78.37-.27.29-1.02 1-1.02 2.43s1.04 2.81 1.19 3c.15.2 2.05 3.13 4.97 4.39 1.84.8 2.57.87 3.49.73.57-.09 1.71-.7 1.95-1.38.24-.68.24-1.26.17-1.38-.07-.12-.27-.2-.63-.49zm-4.1-8.38a.55.55 0 000 1.1c2.42 0 4.39 1.97 4.39 4.39a.55.55 0 101.1 0A5.5 5.5 0 0012.55 6zm0 2.1a.55.55 0 000 1.1c1.26 0 2.29 1.03 2.29 2.29a.55.55 0 101.1 0 3.4 3.4 0 00-3.39-3.39z"
        />
      </svg>
    );
  }
  if (kind === 'copied') {
    return (
      <svg className="h-4 w-4 flex-none text-[#355E54]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    );
  }
  return (
    <svg className="h-4 w-4 flex-none text-[#355E54]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
  'inline-flex min-h-[40px] items-center gap-2 rounded-[6px] bg-[#0D1B1E]/[0.045] px-2.5 py-2 text-left text-[13px] font-semibold text-ink transition-colors duration-150 hover:bg-[#D5E8E0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#355E54]/40';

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
      : 'Open public meetups in Metro Manila, Cebu City, and Phnom Penh on Meet in Asia:';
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

  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => {
          if (!open && wrapRef.current && typeof window !== 'undefined') {
            const rect = wrapRef.current.getBoundingClientRect();
            setAlignRight(rect.left > window.innerWidth - 296);
          }
          setOpen((v) => !v);
          setNote(null);
        }}
        aria-expanded={open}
        className="btn-secondary"
      >
        {label}
      </button>
      {open && (
        <div
          className={`motion-drop absolute z-30 mt-2 w-[min(284px,calc(100vw-2.5rem))] rounded-[8px] border border-hairline bg-white p-3 ${
            alignRight ? 'right-0' : 'left-0 sm:left-auto sm:right-0'
          }`}
        >
          <p className="mb-2 text-xs font-semibold text-ink">
            {cityName ? `Share ${cityName} board` : 'Share open plans'}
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
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#0D1B1E]/[0.08] pt-2">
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
