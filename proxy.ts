import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { safeReturnTo } from '@/lib/authRedirect';
import { previewFixturesOn } from '@/lib/board/previewFlag';

/**
 * Session refresh plus the sign-in gate for member-only pages. There is no onboarding wizard any more: a signed-in member
 * is never redirected anywhere they did not ask for (the old /onboarding and /discover redirects are gone; next.config.ts
 * sends those URLs to /me and /cities). Signed-in members on "/" stay on "/".
 */
const PROTECTED_PREFIXES = ['/me', '/members', '/pass', '/meetups/new'];

const isProtected = (pathname: string) => PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'));

/** Member screens that render sample data in local preview mode (lib/board/previewMember.ts). */
const PREVIEWABLE_PREFIXES = ['/me', '/members', '/pass'];
const isPreviewable = (pathname: string) => PREVIEWABLE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'));

export async function proxy(request: NextRequest) {
  // Showcase screenshots on a development server only (scripts/capture-showcase.ts). A production build ignores the cookie.
  if (process.env.NODE_ENV === 'development' && request.cookies.get('ail_showcase')?.value === '1') {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request: { headers: request.headers } });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const { pathname } = request.nextUrl;

  // No Supabase configured (local preview): nothing to refresh, and member pages handle a missing session themselves.
  if (!supabaseUrl || !supabaseAnonKey) {
    // Local preview with BOARD_PREVIEW_FIXTURES=1: show the sample member screens instead of the sign-in page.
    if (previewFixturesOn() && isPreviewable(pathname)) return response;
    if (isProtected(pathname)) {
      const url = new URL('/join', request.url);
      const back = safeReturnTo(pathname + request.nextUrl.search);
      if (back) url.searchParams.set('returnTo', back);
      return NextResponse.redirect(url);
    }
    return response;
  }

  // Fast path: visitors with no Supabase auth cookie (sb-*) never need a network round-trip to Supabase Auth.
  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith('sb-'));
  if (!hasAuthCookie) {
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return response;
    if (isProtected(pathname)) {
      const url = new URL('/join', request.url);
      const back = safeReturnTo(pathname + request.nextUrl.search);
      if (back) url.searchParams.set('returnTo', back);
      return NextResponse.redirect(url);
    }
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request: { headers: request.headers } });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Admin console: no redirect here (it would reveal that /admin exists); app/admin/layout.tsx renders a 404 for non-staff.
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return response;

  if (!user && isProtected(pathname)) {
    const url = new URL('/join', request.url);
    const back = safeReturnTo(pathname + request.nextUrl.search);
    if (back) url.searchParams.set('returnTo', back);
    const redirect = NextResponse.redirect(url);
    // Keep any cookies Supabase refreshed during this request.
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return response;
}

export const config = {
  // Every page except static files, images and API routes (API routes check the session themselves; the Stripe webhook
  // must receive its raw body untouched).
  matcher: ['/((?!api/|_next/static|_next/image|images/|fonts/|favicon.ico|icon.svg|apple-icon.png|manifest.webmanifest|sw.js|maplibre-gl-worker.mjs|.*\\.(?:png|jpg|jpeg|webp|svg|ico|woff2?)$).*)'],
};
