'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { LogOut } from 'lucide-react';

const TABS = [
  { href: '/admin/reports', label: 'Reports', match: (p: string) => p === '/admin' || p.startsWith('/admin/reports') },
  { href: '/admin/photos', label: 'Photos', match: (p: string) => p.startsWith('/admin/photos') },
  { href: '/admin/members', label: 'Members', match: (p: string) => p.startsWith('/admin/members') },
  { href: '/admin/verifications', label: 'IDs', match: (p: string) => p.startsWith('/admin/verifications') },
  { href: '/admin/moderation', label: 'Chat', match: (p: string) => p.startsWith('/admin/moderation') },
  { href: '/admin/announcements', label: 'News', match: (p: string) => p.startsWith('/admin/announcements') },
  { href: '/admin/notifications', label: 'Alerts', match: (p: string) => p.startsWith('/admin/notifications') },
];

/** Admin Console bar under the site header: ADMIN tag, staff name, Exit, and a scrollable row of section tabs. */
export function AdminHeader({ name }: { name: string }) {
  const pathname = usePathname() || '/admin';
  const navRef = useRef<HTMLElement>(null);

  // Keep the active pill in view, and let a desktop mouse wheel scroll the row sideways.
  useEffect(() => {
    navRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname]);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || nav.scrollWidth <= nav.clientWidth) return;
      e.preventDefault();
      nav.scrollLeft += e.deltaY;
    };
    nav.addEventListener('wheel', onWheel, { passive: false });
    return () => nav.removeEventListener('wheel', onWheel);
  }, []);

  return (
    <div className="w-full min-w-0 border-b border-hairline bg-white">
      <div className="mx-auto flex h-12 max-w-[1200px] items-center justify-between gap-3 px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <span className="tag tag-accent mono text-[11px] font-semibold uppercase tracking-[0.1em]">Admin</span>
          <span className="truncate text-sm font-semibold text-ink">{name}</span>
        </div>
        <Link href="/" className="btn-quiet shrink-0 text-sm">
          <LogOut className="h-4 w-4" aria-hidden />
          Exit
        </Link>
      </div>
      <nav
        ref={navRef}
        className="mx-auto flex w-full min-w-0 max-w-[1200px] items-center gap-2 overflow-x-auto whitespace-nowrap px-4 pb-3 [scrollbar-width:none] md:px-6 [&::-webkit-scrollbar]:hidden"
        aria-label="Admin sections"
      >
        {TABS.map(({ href, label, match }) => {
          const active = match(pathname);
          return (
            <Link key={href} href={href} aria-current={active ? 'page' : undefined} className="chip shrink-0">
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default AdminHeader;
