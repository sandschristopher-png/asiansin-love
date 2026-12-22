import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, type LegalSection } from '@/components/LegalPage';
import { DeleteAccountActions } from '@/components/DeleteAccountActions';
import { SUPPORT_EMAIL, SUPPORT_RESPONSE_EN } from '@/lib/support';
import { SITE_ORIGIN as SITE_URL } from '@/lib/siteUrl';

const TITLE = 'Delete Your Account | Meet in Asia';
const DESCRIPTION =
  'How to delete your Meet in Asia account and data, from the app or by email, what is removed, and what we may keep.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/delete-account` },
  robots: { index: true, follow: true },
};

/**
 * Public account-deletion page (no sign-in needed to read it): the address Google Play's Data safety form asks for.
 * It describes what /api/account/delete and the delete_user_account() function actually do; keep them in step.
 */
const sections: LegalSection[] = [
  {
    id: 'in-app',
    title: 'Delete your account in the app',
    body: (
      <>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Open meetin.asia (or the Android app) and sign in.</li>
        <li>Come back to this page, or choose <strong>Delete account</strong> in the footer of any page.</li>
        <li>Type DELETE and confirm. An active Local Pass is cancelled first.</li>
      </ol>
      <DeleteAccountActions />
      </>
    ),
  },
  {
    id: 'by-email',
    title: 'Cannot sign in? Ask us to delete it',
    body: (
      <>
        <p>
          Email <a href={`mailto:${SUPPORT_EMAIL}?subject=Delete%20my%20account`}>{SUPPORT_EMAIL}</a> from the address you
          signed up with, with the subject &ldquo;Delete my account&rdquo;. We will confirm it is you and delete the account.
        </p>
        <p>{SUPPORT_RESPONSE_EN}</p>
      </>
    ),
  },
  {
    id: 'what-is-deleted',
    title: 'What is deleted',
    body: (
      <ul>
        <li>Your Intro Card and its photo, removed from storage.</li>
        <li>Your meetups (open ones are cancelled at once), seat requests, hellos and Meetup Pass notes.</li>
        <li>Anything left from earlier versions of Meet in Asia: profile, messages, photos, voice notes and verification selfies.</li>
        <li>Your sign-in. You are signed out at once and the account cannot be reopened.</li>
      </ul>
    ),
  },
  {
    id: 'what-is-kept',
    title: 'What we may keep',
    body: (
      <>
        <p>
          Limited records, such as moderation and payment records, where the law requires it or to stop banned scammers from
          returning. They are kept only for as long as that reason applies and are not used for anything else.
        </p>
        <p>
          Your Met IRL count goes with your account. A report about you, or one that quoted your notes, stays with the safety
          team that reviewed it.
        </p>
      </>
    ),
  },
  {
    id: 'plus',
    title: 'If you have a paid membership',
    body: (
      <p>
        An active Local Pass is cancelled automatically when you delete your account. A membership bought earlier in the Android
        app is billed by Google Play: cancel it there under Payments &amp; subscriptions first, or you will keep being billed.
        Deleting does not refund a period you already paid for. See <Link href="/terms#cancellation">Cancellation</Link> and{' '}
        <Link href="/terms#refunds">Refunds</Link>.
      </p>
    ),
  },
  {
    id: 'just-some',
    title: 'Want to remove only some data?',
    body: (
      <p>
        You can edit your Intro Card or remove its photo at any time from My board, and a card you do not renew hides itself
        after 7 days. More in our{' '}
        <Link href="/privacy">Privacy Policy</Link>.
      </p>
    ),
  },
];

export default function DeleteAccountPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Delete your account"
      updated="December 2026"
      intro={
        <p>
          You can delete your Meet in Asia account and its data yourself, any time, or ask us to do it. This page covers the
          Android app and the website.
        </p>
      }
      sections={sections}
    />
  );
}
