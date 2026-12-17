'use client';

import { useState } from 'react';
import { Share2 } from 'lucide-react';

/**
 * "Share this week's board": fetches the public PNG card (/board/[city]/image) and hands it to the native share sheet
 * when the device can share files; otherwise downloads it. The card carries no member photos or private details.
 */
export function ShareBoardButton({ city, cityName }: { city: string; cityName: string }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const share = async () => {
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch(`/board/${city}/image`);
      if (!res.ok) throw new Error('image');
      const blob = await res.blob();
      const file = new File([blob], `meetin-asia-${city}-board.png`, { type: 'image/png' });
      const url = `${window.location.origin}/${city}`;
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.share && nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: `${cityName} board this week`, text: `This week's meetups in ${cityName}: ${url}` });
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

  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" onClick={share} disabled={busy} className="btn-secondary">
        <Share2 aria-hidden className="h-4 w-4 text-accent" />
        {busy ? 'Making card' : "Share this week's board"}
      </button>
      {note && (
        <span role="status" className="text-xs text-muted">
          {note}
        </span>
      )}
    </span>
  );
}
