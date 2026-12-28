import type { Metadata } from 'next';
import { SignalIndexPage } from '@/components/SignalIndexPage';
import { generateMetadata } from '@/lib/metadata';

export const metadata: Metadata = generateMetadata({
  title: 'Browser Fingerprint Signals - Complete Collector Index',
  description:
    'Browse 50+ browser fingerprinting signals including canvas, WebGL, WebRTC, fonts, storage, hardware, accessibility, and anti-fingerprinting checks.',
  path: '/fingerprint',
});

export default function FingerprintIndexPage() {
  return <SignalIndexPage locale="en" />;
}
