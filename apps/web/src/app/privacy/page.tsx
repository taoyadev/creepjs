import type { Metadata } from 'next';
import { PrivacyPage } from '@/components/PrivacyPage';
import { generateMetadata } from '@/lib/metadata';

export const metadata: Metadata = generateMetadata({
  title: 'Privacy Policy',
  description:
    'Learn how CreepJS handles fingerprint data, API tokens, and analytics. Privacy-first defaults with transparent data handling.',
  path: '/privacy',
});

export default function Page() {
  return <PrivacyPage locale="en" />;
}
