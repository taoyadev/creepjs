import type { Metadata } from 'next';
import { SITE_CONFIG, generateMetadata, structuredData } from '@/lib/metadata';
import { StructuredData } from '@/components/StructuredData';

export const metadata: Metadata = generateMetadata({
  title: 'Browser Fingerprint Checker and Comparison Guide',
  description:
    'Compare local browser scans and learn how the optional API sample works, which traits leave your browser and why some counts stay hidden.',
  path: '/checker',
});

export default function CheckerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <StructuredData
        data={[
          structuredData.webPage({
            name: 'Browser Fingerprint Checker',
            description:
              'Compare scans on this device and interpret optional group frequencies.',
            path: '/checker',
          }),
          structuredData.webApplication({
            name: 'Fingerprint Checker',
            description:
              'Run a full browser fingerprint scan with collector coverage and privacy risk analysis.',
            path: '/checker',
          }),
          structuredData.breadcrumb([
            { name: 'Home', url: SITE_CONFIG.url },
            { name: 'Fingerprint Checker', url: `${SITE_CONFIG.url}/checker` },
          ]),
        ]}
      />
      {children}
    </>
  );
}
