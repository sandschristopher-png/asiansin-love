'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

const EXIT_MS = 200;

/**
 * A modal on the native <dialog> (focus trap, Escape and an inert page come with it): a bottom sheet that slides up on
 * phones, a centred panel with a subtle scale and fade from 640px. Motion lives in globals.css under .sheet.
 */
export function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  // The content is on the page only while the sheet is open or sliding away.
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open) {
      delete el.dataset.closing;
      if (!el.open) el.showModal();
      return;
    }
    if (!el.open) return;
    el.dataset.closing = '';
    const id = window.setTimeout(() => {
      delete el.dataset.closing;
      el.close();
      setShown(false);
    }, EXIT_MS);
    return () => window.clearTimeout(id);
  }, [open]);

  // The Android back button sends a plain Escape key to the page, which the dialog's own Escape handling does not see.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-modal={open || undefined}
      aria-label={label}
      className="sheet"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {shown && <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-6">{children}</div>}
    </dialog>
  );
}
