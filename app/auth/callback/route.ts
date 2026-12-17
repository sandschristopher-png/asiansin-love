import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { safeReturnTo } from '@/lib/authRedirect';

/**
 * OAuth (Google) and magic-link landing. Exchanges the code for a session and sends the member on: to the page they
 * were heading to, else My board. There is no onboarding wizard: a member without an Intro Card lands on /me, where
 * the card editor is the first thing on the page.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const next = safeReturnTo(url.searchParams.get('next')) || '/me';
  const joinError = (reason: string) => {
    const back = safeReturnTo(url.searchParams.get('next'));
    return `${origin}/join?error=${encodeURIComponent(reason)}${back ? `&returnTo=${encodeURIComponent(back)}` : ''}`;
  };

  const providerError = url.searchParams.get('error_description') || url.searchParams.get('error');
  if (providerError) {
    console.error('[auth/callback] provider error:', providerError);
    return NextResponse.redirect(joinError(providerError));
  }

  const code = url.searchParams.get('code');
  if (!code) return NextResponse.redirect(joinError('no_code_provided'));

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error('[auth/callback] exchange failed:', error.message);
    return NextResponse.redirect(joinError(error.message));
  }

  const forwardedHost = request.headers.get('x-forwarded-host');
  const base = process.env.NODE_ENV !== 'development' && forwardedHost ? `https://${forwardedHost}` : origin;
  return NextResponse.redirect(`${base}${next}`);
}
