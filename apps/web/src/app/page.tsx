import type { Metadata } from 'next';
import { HomePage } from '@/components/HomePage';
import { generateMetadata } from '@/lib/metadata';

export const metadata: Metadata = generateMetadata({
  description:
    'Check this browser’s fingerprint and public IP risk. See which signals were available, learn what changes an ID and compare saved scans in the checker.',
  path: '/',
});

export default function Page() {
  return <HomePage locale="en" />;
}
