import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { safeReturnTo } from '@/lib/authRedirect';
import { splitLocale } from '@/lib/i18n/site';
import { previewFixturesOn } from '@/lib/board/previewFlag';
import { MEMBER_COOKIE, MEMBER_COOKIE_OPTIONS, RETIRED_COOKIES, cookieOptions, isSessionCookie } from '@/lib/supabase/cookies';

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

/**
 * Keeps the "signed in" marker in step with the session. A member who signed in before sign-in cookies were HttpOnly has no
 * marker yet: the same cookies are written once more as HttpOnly, so nobody has to sign in again.
 */
export async function proxy(request: NextRequest) {
  const response = await gate(request);
  const session = request.cookies.getAll().filter((c) => isSessionCookie(c.name) && c.value);
  const marked = request.cookies.has(MEMBER_COOKIE);
  if (session.length > 0 && !marked) {
    for (const c of session) if (!response.cookies.has(c.name)) response.cookies.set(c.name, c.value, cookieOptions(c.name, { maxAge: MEMBER_COOKIE_OPTIONS.maxAge }));
    response.cookies.set(MEMBER_COOKIE, '1', MEMBER_COOKIE_OPTIONS);
  } else if (session.length === 0 && marked) response.cookies.delete(MEMBER_COOKIE);
  for (const name of RETIRED_COOKIES) if (request.cookies.has(name)) response.cookies.delete(name);
  return response;
}

async function gate(request: NextRequest) {
  // Showcase screenshots on a development server only (scripts/capture-showcase.ts). A production build ignores the cookie.
  if (process.env.NODE_ENV === 'development' && request.cookies.get('ail_showcase')?.value === '1') {
    return NextResponse.next();
  }

  // /km/cities and /th/cities show the page at /cities; the address stays as it is and the browser translates it (lib/i18n).
  const { locale, path: pathname } = splitLocale(request.nextUrl.pathname);
  const page = () => {
    if (!locale) return NextResponse.next({ request: { headers: request.headers } });
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    return NextResponse.rewrite(url, { request: { headers: request.headers } });
  };
  const join = locale ? `/${locale}/join` : '/join';
  let response = page();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

  // No Supabase configured (local preview): nothing to refresh, and member pages handle a missing session themselves.
  if (!supabaseUrl || !supabaseAnonKey) {
    // Local preview with BOARD_PREVIEW_FIXTURES=1: show the sample member screens instead of the sign-in page.
    if (previewFixturesOn() && isPreviewable(pathname)) return response;
    if (isProtected(pathname)) {
      const url = new URL(join, request.url);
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
      const url = new URL(join, request.url);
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
        response = page();
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, cookieOptions(name, options)));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Admin console: no redirect here (it would reveal that /admin exists); app/admin/layout.tsx renders a 404 for non-staff.
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return response;

  if (!user && isProtected(pathname)) {
    const url = new URL(join, request.url);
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
