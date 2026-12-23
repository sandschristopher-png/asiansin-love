import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo/pageMeta';
import Link from 'next/link';
import { LegalPage, type LegalSection } from '@/components/LegalPage';
import { SUPPORT_EMAIL, SUPPORT_RESPONSE_EN } from '@/lib/support';

export const metadata: Metadata = pageMeta({
  title: 'Contact',
  description: 'How to reach the Meet in Asia team for support, safety reports, and privacy requests.',
  path: '/contact',
});

const sections: LegalSection[] = [
  {
    title: 'Support',
    body: (
      <>
        <p>
          For help with your account, a meetup, or a safety question, email{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. Include the email you signed up with so we can find your
          account.
        </p>
        <p>{SUPPORT_RESPONSE_EN}</p>
      </>
    ),
  },
  {
    title: 'Safety reports',
    body: (
      <p>
        To report a member, card, meetup or note, use the Report button next to it: it reaches our moderators fastest and keeps
        the content as evidence. See the <Link href="/safety">Safety page</Link> for what to watch for.
      </p>
    ),
  },
  {
    title: 'Privacy requests',
    body: (
      <p>
        To access or delete your data, email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or <Link href="/delete-account">delete your account</Link> yourself. The{' '}
        <Link href="/privacy">Privacy Policy</Link> explains what we keep and for how long.
      </p>
    ),
  },
];

export default function ContactPage() {
  return (
    <LegalPage
      title="Contact us"
      updated="December 2026"
      intro={<p>We read every message. Here is the quickest way to reach us for each kind of request.</p>}
      sections={sections}
    />
  );
}
