import type { Metadata } from 'next';
import { Photo } from '@/components/site/Photo';
import { Accent } from '@/components/site/SectionHeading';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/server/clients';
import { safeReturnTo } from '@/lib/authRedirect';
import { JoinForm } from './JoinForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Join',
  description: 'Join Meet in Asia to post meetups, ask for seats and say hi to people around Cebu City, Manila and Phnom Penh. Free, 18+.',
  alternates: { canonical: 'https://meetin.asia/join' },
};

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
    <div className="band-alabaster overflow-x-clip">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-4 py-10 md:px-6 md:py-16 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:py-20">
        {/* The form comes first at every width: nothing pushes it below a photo on phones. */}
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="eyebrow">Free · 18+</p>
            <h1 className="heading-editorial text-[34px] md:text-[42px]">
              Join the <Accent>board</Accent>
            </h1>
            <p className="text-[15px] leading-relaxed text-ink-soft">
              Post a meetup, ask for a seat, say hi to people around your district. Contact details stay masked until you meet.
            </p>
          </div>
          <JoinForm returnTo={returnTo} initialError={errorText(error)} />
        </div>

        {/* Desktop only: the iced matcha photo, shown whole, with a charcoal-teal scrim and editorial type at the bottom. */}
        <div className="hidden lg:block">
          <Photo
            src="/images/camille/sample-matcha.webp"
            alt="Camille, our editorial host, holding an iced matcha at a cafe terrace"
            width={800}
            height={800}
            sizes="(min-width: 1200px) 640px, 50vw"
            caption="Camille is our editorial host, not a member."
          >
            <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#172326]/85 via-[#172326]/30 to-transparent" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 p-8">
              <p className="eyebrow !text-[#C9DCE0]">Cebu City · Manila · Phnom Penh</p>
              <p className="mt-3 max-w-[460px] text-[30px] leading-[1.12] tracking-[-0.02em] text-[#F7F8F7]">
                <span className="font-accent italic">Coffee, matcha, and small-group plans in public places.</span>
              </p>
            </div>
          </Photo>
        </div>
      </div>
    </div>
  );
}
