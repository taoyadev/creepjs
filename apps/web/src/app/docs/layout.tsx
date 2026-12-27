import type { Metadata } from 'next';
import { SITE_CONFIG, generateMetadata, structuredData } from '@/lib/metadata';
import { StructuredData } from '@/components/StructuredData';

export const metadata: Metadata = generateMetadata({
  title: 'Browser SDK and API Guide',
  description:
    'Choose between a local browser check, an optional comparison and an authenticated fingerprint submission. Read API limits, cache behavior and recovery steps.',
  path: '/docs',
});

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <StructuredData
        data={[
          structuredData.webPage({
            name: 'CreepJS Documentation',
            description:
              'Developer documentation for the CreepJS API, SDK, browser collectors, and privacy-first integration patterns.',
            path: '/docs',
          }),
          structuredData.softwareApplication(),
          structuredData.breadcrumb([
            { name: 'Home', url: SITE_CONFIG.url },
            { name: 'Documentation', url: `${SITE_CONFIG.url}/docs` },
          ]),
        ]}
      />
      {children}
    </>
  );
}
