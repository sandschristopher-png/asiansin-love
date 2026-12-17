'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { Wordmark } from '@/components/site/Wordmark';
import { SearchBox } from '@/components/site/SearchBox';

const LINKS = [
  { href: '/cities', label: 'Cities' },
  { href: '/tables', label: 'Tables' },
  { href: '/map', label: 'Spot map' },
  { href: '/safety', label: 'Safety' },
];

/**
 * The one sticky header: wordmark left, centred city / spot search, sentence-case links, one glowing CTA.
 * On "/" the header search stays hidden while the hero search (#hero-search) is on screen and appears once it scrolls
 * away, so there are never two search bars in view.
 */
export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname() || '/';
  const isHome = pathname === '/';
  // Whether the hero search is on screen (only meaningful on "/"; the observer reports on its first callback).
  const [heroInView, setHeroInView] = useState(true);
  const heroVisible = isHome && heroInView;
  // The menu belongs to the page it was opened on, so it closes by itself on navigation.
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const menuOpen = menuFor === pathname;
  const setMenuOpen = (open: boolean | ((v: boolean) => boolean)) =>
    setMenuFor((cur) => {
      const next = typeof open === 'function' ? open(cur === pathname) : open;
      return next ? pathname : null;
    });

  useEffect(() => {
    if (!isHome) return;
    const el = document.getElementById('hero-search');
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setHeroInView(entry.isIntersecting), { rootMargin: '-64px 0px 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [isHome]);

  const cta = signedIn ? { href: '/tables/new', label: '+ Open a table' } : { href: '/join', label: 'Join' };
  const active = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-white">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-4 px-4 md:px-6">
        <div className="flex flex-none items-center lg:w-[220px]">
          <Wordmark />
        </div>

        <div className="hidden min-w-0 flex-1 justify-center md:flex">
          <div className={`w-full max-w-[420px] transition-opacity duration-200 ${heroVisible ? 'pointer-events-none invisible opacity-0' : 'opacity-100'}`} aria-hidden={heroVisible}>
            <SearchBox />
          </div>
        </div>

        <nav aria-label="Main" className="ml-auto hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active(l.href) ? 'page' : undefined}
              className={`rounded-[6px] px-3 py-2 text-sm font-medium ${active(l.href) ? 'text-accent-strong' : 'text-ink hover:bg-mist'}`}
            >
              {l.label}
            </Link>
          ))}
          {signedIn && (
            <Link href="/me" className={`rounded-[6px] px-3 py-2 text-sm font-medium ${active('/me') ? 'text-accent-strong' : 'text-ink hover:bg-mist'}`}>
              My board
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-2">
          <Link href={cta.href} className="btn-secondary">
            {cta.label}
          </Link>
          <button
            type="button"
            className="btn-secondary !min-h-10 !w-10 !px-0 lg:!hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="motion-drop border-t border-hairline bg-white lg:hidden">
          <div className="mx-auto max-w-[1200px] space-y-3 px-4 py-4 md:px-6">
            <div className="md:hidden">
              <SearchBox onNavigate={() => setMenuOpen(false)} />
            </div>
            <nav aria-label="Mobile" className="grid gap-1">
              {[...LINKS, ...(signedIn ? [{ href: '/me', label: 'My board' }] : [{ href: '/join', label: 'Sign in' }])].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active(l.href) ? 'page' : undefined}
                  className={`rounded-[6px] px-3 py-2.5 text-[15px] font-medium ${active(l.href) ? 'bg-accent-tint text-accent-strong' : 'text-ink hover:bg-mist'}`}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
