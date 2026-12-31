import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo/pageMeta';
import Link from 'next/link';
import { LegalPage, type LegalSection } from '@/components/LegalPage';
import { SUPPORT_EMAIL, SUPPORT_RESPONSE_EN } from '@/lib/support';

export const metadata: Metadata = pageMeta({
  title: 'Privacy Policy',
  description: 'What Meet in Asia collects, why, who sees it, and how to delete it. No location history and no sale of data.',
  path: '/privacy',
});

const sections: LegalSection[] = [
  {
    id: 'collect',
    title: 'What we collect',
    body: (
      <>
        <ul>
          <li>
            <strong>Account:</strong> your email address, or the name, profile photo and email Google or LINE shares when you
            continue with either one (LINE may not share an email). We never show that name; you choose your own display name.
          </li>
          <li>
            <strong>Intro card:</strong> display name, city and district, living here or visiting (and an optional month), what you
            are looking for, languages, a short intro and one optional photo. Photos are re-encoded in your browser before upload,
            which removes camera and location metadata.
          </li>
          <li>
            <strong>Board activity:</strong> meetups you host and the public place you name, seat requests, hellos, group chat messages and notes, check-ins, no-show marks and
            reports. We never ask for or store your device location.
          </li>
          <li>
            <strong>City alerts:</strong> if you ask to be notified when a meetup is posted in a city, we store your email and the
            city you chose until you turn those alerts off.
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
        <li>To run the board: show meetup cards, intro cards to signed-in members, seat requests and meetup passes.</li>
        <li>To keep it safe: screen posts and notes for scams and contact details, act on reports, and stop banned accounts returning.</li>
        <li>To send you notifications about your meetups, hellos, passes, and any city alerts you asked for. Every email has a link
          to turn those emails off.</li>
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
          <strong>Anyone:</strong> meetup cards (title, public place, time slot, intent, any ladies only note, the host&apos;s first name and Met IRL
          count) and the weekly board share card, which never includes photos or member names.
        </p>
        <p>
          <strong>Signed-in members:</strong> live intro cards in a city, including your photo. Cards hide after 7 days until you
          tap Still around, and members you block never see you.
        </p>
        <p>
          <strong>People on the same meetup pass:</strong> the public place, the time window, your first name, your check-in status and
          the messages you post (with contact details masked).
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
          <li>Resend: sends sign-in codes and any meetup emails.</li>
          <li>Google: sign-in when you choose Continue with Google.</li>
          <li>LINE: sign-in when you choose Continue with LINE.</li>
          <li>Cloudflare Turnstile: bot checks on sign-up and posting forms.</li>
          <li>Stripe: Local Pass payments.</li>
        </ul>
        <p>We may also disclose information when the law requires it or to protect people from serious harm or fraud.</p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies and storage on your device',
    body: (
      <>
        <p>
          Only what the site needs to work. No advertising, analytics or tracking cookies, ours or anyone else&apos;s. If you are
          signed out and only browse, we set no cookies unless you choose a language or close the language banner.
        </p>
        <ul>
          <li>
            <strong>Sign-in</strong> (names starting with sb-): keeps you signed in. Page scripts cannot read it. Lasts up to 400 days
            from your last visit, or until you sign out.
          </li>
          <li>
            <strong>Sign-in check</strong> (ending in code-verifier): proves the person who finishes signing in is the one who
            started. Removed when sign-in finishes, or after an hour.
          </li>
          <li>
            <strong>Signed-in marker</strong> (mia_member): shows the right menu links. It holds no personal data and lasts as long as
            the sign-in.
          </li>
          <li>
            <strong>Language</strong> (mia_lang): remembers the language you pick, or that you closed the language banner. Lasts one
            year. If you are signed in, we also save the choice to your account so it follows you to other devices.
          </li>
          <li>
            <strong>Offline copy:</strong> your browser keeps images, fonts and an offline page so the site opens faster. It never holds
            your board, passes or chats. Replaced when we update it, or until you clear your browser data.
          </li>
          <li>
            <strong>Device storage:</strong> the Android app keeps the page to return to while you sign in, then removes it. Browsers
            with alerts turned on may keep a note that saving them failed, until it works. Group chat keeps whether you muted its sound
            and when the last chime played, until you clear your browser data.
          </li>
        </ul>
        <p>
          If a page crashes, its address and the technical error go to our own server log, without your name or anything you typed.
        </p>
        <p>
          Your city comes from the page you open or your intro card, so it is not stored in a cookie. Google, LINE and Stripe set their
          own cookies on their own pages if you choose to use them. If a Cloudflare bot check is shown, Cloudflare may set one to
          tell people from bots.
        </p>
      </>
    ),
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    body: (
      <p>
        Ended meetups stay in our records as an archive and leave the public board when their slot ends. Your intro card stays
        until you edit or delete it. Data from earlier versions of Meet in Asia, such as old profiles, messages and photos, is
        not shown to other members and is removed when you delete your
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
          Delete your account on our <Link href="/delete-account">account deletion page</Link>, linked in the footer of every page.
          This removes your intro card, photo, meetups, notes and sign-in.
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
        Data is encrypted in transit. Member photos, including ones from earlier versions, are kept in private storage. Intro card photos
        are shown only through short-lived signed links.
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
      title="Privacy Policy"
      updated="December 2026"
      intro={
        <p>
          Meet in Asia is a city social board for public meetups and small-group hangouts. This policy explains what we
          collect, why, who sees it, and the control you have over it.
        </p>
      }
      sections={sections}
    />
  );
}
