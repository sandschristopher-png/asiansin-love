import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, type LegalSection } from '@/components/LegalPage';
import { SUPPORT_EMAIL, SUPPORT_RESPONSE_EN } from '@/lib/support';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'What Meet in Asia collects, why, who sees it, and how to delete it. No location history, no sale of data.',
  alternates: { canonical: 'https://meetin.asia/privacy' },
};

const sections: LegalSection[] = [
  {
    id: 'collect',
    title: 'What we collect',
    body: (
      <>
        <ul>
          <li>
            <strong>Account:</strong> your email address, or the name and email Google shares when you continue with Google. We
            never show your Google name; you choose your own display name.
          </li>
          <li>
            <strong>Intro Card:</strong> display name, city and district, living here or visiting (and an optional month), what you
            are looking for, languages, a short intro and one optional photo. Photos are re-encoded in your browser before upload,
            which removes camera and location metadata.
          </li>
          <li>
            <strong>Board activity:</strong> tables you host, seat requests, hellos, Table Pass notes, check-ins, no-show marks and
            reports.
          </li>
          <li>
            <strong>Check-in location:</strong> if you allow it, your device position is sent once at check-in, compared with the
            venue on our server, and discarded. We store only a yes or no (within 300 m of the venue). We do not keep location
            history.
          </li>
          <li>
            <strong>Billing:</strong> if you buy Local Pass, Stripe processes the payment. We store your Stripe customer and
            subscription ids, plan and renewal date, never your card number.
          </li>
          <li>
            <strong>Technical:</strong> IP address, device and browser type, and security logs used to stop abuse.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'use',
    title: 'How we use it',
    body: (
      <ul>
        <li>To run the board: show tables, Intro Cards to signed-in members, seat requests and Table Passes.</li>
        <li>To keep it safe: screen posts and notes for scams and contact details, act on reports, and stop banned accounts returning.</li>
        <li>To send you notifications about your tables, hellos and passes.</li>
        <li>To bill Local Pass if you choose it.</li>
      </ul>
    ),
  },
  {
    id: 'visibility',
    title: 'What other people see',
    body: (
      <>
        <p>
          <strong>Anyone:</strong> open tables (title, public venue, district, time slot, intent, the host&apos;s first name and Met IRL
          count) and the weekly board share card, which never includes photos or member names.
        </p>
        <p>
          <strong>Signed-in members:</strong> live Intro Cards in a city, including your photo. Cards hide after 7 days until you
          tap Still around, and members you block never see you.
        </p>
        <p>
          <strong>People on the same Table Pass:</strong> the venue, the time window, your first name, your check-in status and
          the notes you post (with contact details masked).
        </p>
      </>
    ),
  },
  {
    id: 'sharing',
    title: 'Who we share data with',
    body: (
      <>
        <p>We do not sell personal data. We share it only with service providers that help us run Meet in Asia:</p>
        <ul>
          <li>Supabase: database, sign-in and private file storage.</li>
          <li>Vercel: hosting.</li>
          <li>Google: sign-in when you choose Continue with Google.</li>
          <li>Cloudflare Turnstile: bot checks on sign-up and posting forms.</li>
          <li>Stripe: Local Pass payments.</li>
          <li>
            OpenFreeMap and OpenStreetMap: Spot Map tiles. When you open the map your device contacts them directly, so they can
            see your IP address and the area you view.
          </li>
        </ul>
        <p>We may also disclose information when the law requires it or to protect people from serious harm or fraud.</p>
      </>
    ),
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    body: (
      <p>
        Ended tables stay in our records as an archive and leave the public board when their slot ends. Your Intro Card stays
        until you edit or delete it. Data from earlier versions of Meet in Asia stays private and is removed when you delete your
        account. We keep limited moderation and payment records where the law requires it or to keep banned accounts out.
      </p>
    ),
  },
  {
    id: 'delete',
    title: 'Deleting your account and data',
    body: (
      <>
        <p>
          Delete your account from My board, or follow the steps on our <Link href="/delete-account">account deletion page</Link>.
          This removes your Intro Card, photo, tables, notes and sign-in.
        </p>
        <p>
          Deleting your account does not cancel a subscription by itself. Cancel Local Pass from My board (Manage billing) first,
          or an earlier membership bought in the Android app in Google Play.
        </p>
      </>
    ),
  },
  {
    id: 'security',
    title: 'Security',
    body: (
      <p>
        Data is encrypted in transit. Member photos sit in a private bucket and are served only through short-lived signed links.
        Database rules stop members from editing anything but their own content, and access to member data is limited to the
        team members who need it.
      </p>
    ),
  },
  {
    id: 'rights',
    title: 'Your rights and contact',
    body: (
      <p>
        Depending on where you live you may have the right to access, correct, export or delete your data, or to object to some
        processing. Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> from the address you signed up with.{' '}
        {SUPPORT_RESPONSE_EN} See also our <Link href="/terms">Terms of Service</Link> and <Link href="/safety">Safety page</Link>.
      </p>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy Policy"
      updated="December 2026"
      intro={
        <p>
          Meet in Asia is a city social board for public coffee meetups and small-group hangouts. This policy explains what we
          collect, why, who sees it, and the control you have over it.
        </p>
      }
      sections={sections}
    />
  );
}
