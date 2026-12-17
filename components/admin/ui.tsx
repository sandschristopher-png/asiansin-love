'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { Loader2, UserRound, X } from 'lucide-react';

/** JSON fetch for /api/admin/*: resolves the body or throws the route's error message. */
export async function adminFetch<T = unknown>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json as T;
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function AdminAvatar({ url, name, size = 40 }: { url: string | null; name: string; size?: number }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={name} width={size} height={size} className="rounded-[6px] object-cover shrink-0 bg-[#EEF5F5]/60" style={{ width: size, height: size }} />
  ) : (
    <span className="rounded-[6px] shrink-0 bg-[#EEF5F5]/60 flex items-center justify-center text-[#566669]" style={{ width: size, height: size }}>
      <UserRound className="w-1/2 h-1/2" aria-hidden />
    </span>
  );
}

export function PageTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-4">
      <div>
        <h1 className="text-lg font-semibold text-[#192325]">{title}</h1>
        {subtitle && <p className="text-xs text-[#192325]/75 mt-0.5">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function Notice({ kind, children }: { kind: 'error' | 'success'; children: React.ReactNode }) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`mb-4 rounded-[8px] border px-3 py-2 text-sm ${
 kind === 'error' ? 'border-danger bg-white text-danger' : 'border-accent bg-accent-tint text-accent-strong'
 }`}
    >
      {children}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, body }: { icon: React.ComponentType<{ className?: string }>; title: string; body: string }) {
  return (
    <div className="rounded-[8px] border border-dashed border-[#DDE4E4] bg-white py-14 px-6 text-center">
      <Icon className="w-8 h-8 mx-auto text-[#566669]" />
      <p className="mt-3 font-semibold text-[#192325]">{title}</p>
      <p className="mt-1 text-sm text-[#192325]/75">{body}</p>
    </div>
  );
}

export function Loading() {
  return (
    <div className="py-16 flex justify-center text-[#566669]">
      <Loader2 className="w-6 h-6 animate-spin" aria-label="Loading" />
    </div>
  );
}

/** Mobile bottom sheet pinned to the app's 480px frame; closes on backdrop tap or Escape. */
export function BottomSheet({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (typeof document === 'undefined') return null;
  // Portalled to <body>: <main> keeps a transform from its page-in animation, which would otherwise
  // trap this fixed overlay inside <main> and leave the form behind it uncovered and clickable.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-label="Close" onClick={onClose} />
      <div className="relative w-full max-w-[480px] mx-auto max-h-[85dvh] rounded-t-[8px] bg-white flex flex-col">
        <div className="pt-2.5 pb-1 flex justify-center" aria-hidden>
          <span className="w-10 h-1 rounded-[6px] bg-[#EEF5F5]/60" />
        </div>
        <header className="flex items-start justify-between gap-3 px-4 pb-3 border-b border-[#DDE4E4]">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#192325]">{title}</p>
            {subtitle && <p className="text-[11px] text-[#192325]/75 truncate">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="p-1.5 -mr-1.5 rounded-lg hover:bg-[#EEF5F5]/40" aria-label="Close">
            <X className="w-4 h-4 text-[#192325]/75" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>,
    document.body
  );
}

type BtnTone = 'primary' | 'neutral' | 'danger' | 'warn';
const TONES: Record<BtnTone, string> = {
  primary: 'bg-[#566669] hover:bg-[#326273] text-white border-transparent',
  neutral: 'bg-white text-[#192325] border-[#DDE4E4] hover:bg-[#EEF5F5]/40',
  danger: 'bg-danger text-white border-transparent hover:bg-[#A02F25]',
  warn: 'bg-mist text-ink border-hairline-strong hover:bg-accent-tint',
};

export function AdminButton({
  tone = 'neutral',
  size = 'sm',
  busy,
  className = '',
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: BtnTone; size?: 'sm' | 'lg'; busy?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={busy || rest.disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-[8px] border font-medium transition ${size === 'lg' ? 'h-10 px-4 text-sm' : 'px-3 py-1.5 text-xs'} disabled:opacity-50 disabled:cursor-not-allowed ${TONES[tone]} ${className}`}
    >
      {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
