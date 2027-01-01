import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo/pageMeta';
import Link from 'next/link';
import { LegalPage, type LegalSection } from '@/components/LegalPage';
import { SUPPORT_EMAIL, SUPPORT_RESPONSE_EN } from '@/lib/support';

export const metadata: Metadata = pageMeta({
  title: 'Terms of Service',
  description: 'The rules for using Meet in Asia: who can join, conduct, public meetups, billing, cancellation, and refunds.',
  path: '/terms',
});

const sections: LegalSection[] = [
  {
    id: 'eligibility',
    title: 'Who can use Meet in Asia',
    body: (
      <>
        <p>
          Meet in Asia is a city social board for public meetups and small-group hangouts in Metro Manila, Cebu, Phnom
          Penh, Bangkok, and Chiang Mai. You must be <strong>at least 18 years old</strong> (or the age of majority where you live, if higher) to create an
          account. By signing up you confirm that you meet this requirement and that what you post about yourself is true.
        </p>
        <p>One person, one account. Accounts may not be shared, sold or transferred.</p>
      </>
    ),
  },
  {
    id: 'conduct',
    title: 'What is not allowed',
    body: (
      <>
        <p>The board is for meeting people in public places. The following are banned and lead to removal:</p>
        <ul>
          <li>Commercial solicitation of any kind: advertising, selling, recruiting or paid meetups.</li>
          <li>Sexual or adult content, sexual offers, and comments about anyone&apos;s body.</li>
          <li>Using the board for dating: asking members for dates, or flirting after someone has shown they aren&apos;t interested.</li>
          <li>
            Asking for, offering or sending money, mobile load, e-wallet or bank transfers (GCash, Maya, PromptPay, TrueMoney, ABA, Wing and similar), gift cards, crypto,
            loans or &quot;allowances&quot;.
          </li>
          <li>Pushing members to other apps or channels, scams, investment schemes and fake accounts.</li>
          <li>Harassment, hate speech, threats, impersonation and photos that are not you.</li>
          <li>Meeting anywhere other than the public place named on a meetup card, or at a private home, condo or hotel room.</li>
        </ul>
        <p>
          Posts and notes are screened automatically. Items reported by two different members are hidden until our team
          reviews them, and serious or repeated violations lead to permanent removal. See our <Link href="/safety">Safety page</Link>.
        </p>
      </>
    ),
  },
  {
    id: 'meetups',
    title: 'Meetups, seats and check-ins',
    body: (
      <>
        <p>
          Hosts name a public place, a day in the next two weeks and a time slot. Meetup cards leave the board when their slot
          ends. Hosts may mark a meetup ladies only and approve or decline seat requests; nobody is owed a seat.
        </p>
        <p>
          Met IRL counts come only from mutual check-ins during a meetup&apos;s time window and count once per pair per week. A host
          may mark an approved guest who did not check in as a no-show; two no-shows in 30 days pause seat requests for 7 days.
          Trying to fake check-ins or no-shows is a violation of these terms.
        </p>
      </>
    ),
  },
  {
    id: 'content',
    title: 'Your content',
    body: (
      <>
        <p>
          You keep ownership of your intro card, photo, meetup cards and notes. You give Meet in Asia a worldwide, non-exclusive,
          royalty-free license to host, display and process that content only to run, secure and improve the service. This
          license ends when you delete the content or your account, except where we must keep records for legal or safety
          reasons.
        </p>
        <p>You are responsible for what you post and must have the right to share it.</p>
      </>
    ),
  },
  {
    id: 'local-pass',
    title: 'Local Pass and billing',
    body: (
      <>
        <p>
          Browsing, your intro card, one active meetup, Say hi, check-ins and Met IRL are free. Local Pass is an optional
          subscription that adds up to 3 active meetups, posting in all five cities, weekly repeat, instant district alerts,
          and private meetup invite links. It costs the same for everyone:
        </p>
        <ul>
          <li>Monthly: $4 USD per month.</li>
          <li>Annual: $36 USD per year.</li>
        </ul>
        <p>
          Local Pass is billed by Stripe on meetin.asia and <strong>renews automatically</strong> at the end of each period until
          you cancel. Taxes may apply. If a price changes, the new price applies from your next renewal and we will tell you
          before it does. Local Pass never buys Met IRL counts, badges, placement or visibility.
        </p>
      </>
    ),
  },
  {
    id: 'cancellation',
    title: 'Cancellation',
    body: (
      <>
        <p>
          <strong>Cancel any time</strong> from My board (Manage billing), or by emailing{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. Cancelling stops future renewals; you keep Local Pass until the end
          of the period you already paid for. Please cancel before you delete your account.
        </p>
        <p>
          A membership bought earlier in the Android app is billed by Google Play: cancel it under Subscriptions in the Play
          Store, or email us.
        </p>
        <p>{SUPPORT_RESPONSE_EN}</p>
      </>
    ),
  },
  {
    id: 'refunds',
    title: 'Refunds',
    body: (
      <>
        <p>Payments are non-refundable except where the law requires otherwise.</p>
        <p>
          Accidental charges, duplicate billing and technical billing errors are reviewed case by case when reported promptly.
          Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> from the address you signed up with and include the date
          and amount of the charge. Please contact us before opening a dispute with your bank or card issuer.
        </p>
      </>
    ),
  },
  {
    id: 'responsibility',
    title: 'Safety and your responsibility',
    body: (
      <p>
        We screen posts, mask contact details and remove accounts that break these rules, but we cannot run background checks
        or guarantee how other members behave. Meet only at the public place named on the meetup card, arrange your own transport, never send
        money, and report anything that feels wrong.
      </p>
    ),
  },
  {
    id: 'liability',
    title: 'Disclaimers and limitation of liability',
    body: (
      <>
        <p>
          The service is provided &quot;as is&quot; and &quot;as available&quot;, without warranties of any kind, to the extent the
          law allows. We do not promise that a meetup will fill or that the service will be uninterrupted or error-free.
        </p>
        <p>
          To the fullest extent permitted by law, Meet in Asia is not liable for indirect, incidental or consequential damages,
          or for the conduct of any member on or off the service. Our total liability for any claim is limited to the amount
          you paid us in the 12 months before the claim. Nothing here limits rights you have under consumer laws that cannot be
          waived.
        </p>
      </>
    ),
  },
  {
    id: 'ending',
    title: 'Ending your account',
    body: (
      <p>
        You can <Link href="/delete-account">delete your account</Link> at any time. We may suspend or remove accounts that break
        these terms or put other members at risk.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    body: (
      <p>
        We may update these terms. If a change is significant we will tell you on the site. Continuing to use Meet in Asia after
        a change means you accept the updated terms. Read how we handle your data in our <Link href="/privacy">Privacy Policy</Link>.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="December 2026"
      intro={
        <p>
          These terms are an agreement between you and Meet in Asia. By creating an account or using the service, you agree to
          them. Questions: <a href={`mailto:${SUPPORT_EMAIL}`} className="link">{SUPPORT_EMAIL}</a>.
        </p>
      }
      sections={sections}
    />
  );
}
