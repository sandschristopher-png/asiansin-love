import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo/pageMeta';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/server/clients';
import { safeReturnTo } from '@/lib/authRedirect';
import { JoinForm } from './JoinForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = pageMeta({
  title: 'Join',
  description: 'Join free to post a meetup or ask for a seat in Metro Manila, Cebu City, Phnom Penh, or Bangkok. Public places only, 18+.',
  path: '/join',
});

type Props = { searchParams: Promise<{ returnTo?: string; error?: string }> };

function errorText(raw: string | undefined): string | null {
  if (!raw) return null;
  if (/expired|invalid/i.test(raw)) return 'That sign-in link has expired or was already used. Request a new one.';
  if (/code verifier|flow state/i.test(raw)) return 'Open the sign-in link on the same device and browser you requested it from.';
  return 'Sign-in did not finish. Please try again.';
}

export default async function JoinPage({ searchParams }: Props) {
  const { returnTo: raw, error } = await searchParams;
  const returnTo = safeReturnTo(raw);
  if (await currentUser()) redirect(returnTo || '/me');
  return (
    <div className="bg-canvas">
      {/* One centred column: heading, one line, then the form. No photo or overlay text on this page. */}
      <div className="mx-auto max-w-[440px] space-y-6 px-6 py-20">
        <div className="space-y-2">
          <h1 className="display text-[34px] font-semibold md:text-[44px]">Join the board</h1>
          <p className="text-[15px] leading-relaxed text-ink-soft">
            Free, 18+. Post a meetup, ask for a seat, say hi to people around your district. Contact details stay private until
            you meet.
          </p>
        </div>
        <JoinForm returnTo={returnTo} initialError={errorText(error)} />
      </div>
    </div>
  );
}
