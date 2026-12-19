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
  'min-h-[40px] rounded-[6px] bg-[#0D1B1E]/[0.045] px-3 py-2 text-left text-[13px] font-semibold text-ink transition-colors duration-150 hover:bg-[#D5E8E0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#355E54]/40';

/**
 * Board share menu for /cities/[slug] and /meetups: direct sharing for the top apps in the Philippines and Cambodia
 * (Facebook, Messenger, Telegram, WhatsApp, Viber, Copy link, native OS share) plus the downloadable board PNG card.
 */
export function ShareBoardButton({
  city,
  cityName,
  label = "Share this week's board",
}: {
  city: string | null;
  cityName: string | null;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const [busy, setBusy] = useState(false);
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
    const url = city ? `${origin}/cities/${city}` : `${origin}/meetups`;
    const title = cityName ? `Open meetups in ${cityName} | Meet in Asia` : 'Open meetups | Meet in Asia';
    const text = cityName
      ? `Open public meetups in ${cityName} on Meet in Asia:`
      : 'Open public meetups in Manila, Cebu City, and Phnom Penh on Meet in Asia:';
    return { url, title, text };
  };

  const flash = (msg: string) => {
    setNote(msg);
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
        flash('Board card downloaded.');
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') flash('Could not make the card. Try again.');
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
    flash(ok ? 'Link copied.' : 'Could not copy link.');
  };

  const channels = channelOrder(city);

  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => {
          if (!open && wrapRef.current && typeof window !== 'undefined') {
            const rect = wrapRef.current.getBoundingClientRect();
            setAlignRight(rect.left > window.innerWidth - 288);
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
          className={`motion-drop absolute z-30 mt-2 w-[min(272px,calc(100vw-2.5rem))] rounded-[8px] border border-hairline bg-white p-3 ${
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
                  void triggerChannel(ch, url, text, flash);
                }}
              >
                {CHANNEL_LABELS[ch]}
              </button>
            ))}
            <button type="button" className={ITEM_BTN} onClick={copyLink}>
              Copy link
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

/** Inline social share card for an individual meetup page (/meetups/[id]). */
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
            {CHANNEL_LABELS[ch]}
          </button>
        ))}
        <button
          type="button"
          className={ITEM_BTN}
          onClick={async () => {
            const { url } = getTarget();
            const ok = await copyText(url);
            setNote(ok ? 'Link copied.' : 'Could not copy link.');
          }}
        >
          Copy link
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
