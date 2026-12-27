import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SITE_CONFIG, generateMetadata, structuredData } from '@/lib/metadata';
import { StructuredData } from '@/components/StructuredData';
import { HomeFingerprintScan } from '@/components/home/HomeFingerprintScan';
import { LiveIpCard } from '@/components/home/LiveIpCard';

export const metadata: Metadata = generateMetadata({
  description:
    'Check this browser’s fingerprint and public IP risk. See which signals were available, learn what changes an ID and compare saved scans in the checker.',
  path: '/',
});

export default function HomePage() {
  return (
    <>
      <StructuredData
        data={[
          structuredData.webPage({
            name: SITE_CONFIG.title,
            description: SITE_CONFIG.description,
            path: '/',
          }),
          structuredData.webApplication({
            name: 'CreepJS Browser Fingerprint and IP Risk Platform',
            description:
              'Inspect browser signals and public IP risk with explained results.',
            path: '/',
          }),
          structuredData.breadcrumb([{ name: 'Home', url: SITE_CONFIG.url }]),
        ]}
      />
      <div className="container mx-auto max-w-6xl space-y-8 px-4 py-6 md:px-8 md:py-10">
        <header className="max-w-3xl space-y-3">
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            Browser fingerprint check
          </h1>
          <p className="text-muted-foreground leading-7">
            With JavaScript enabled, CreepJS scans this browser on load. Inspect
            your signals here or compare saved scans in the checker.
          </p>
          <p className="text-muted-foreground text-sm leading-6">
            The fingerprint stays in this tab. Its WebRTC check contacts Google
            STUN servers, which see your IP address. A separate request checks
            your public IP.{' '}
            <Link
              href="/privacy#data"
              className="text-primary underline underline-offset-4"
            >
              Data handling
            </Link>
          </p>
        </header>
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="live-only min-w-0">
            <HomeFingerprintScan />
          </div>
          <div className="grid min-w-0 gap-5">
            <div className="live-only">
              <LiveIpCard />
            </div>
            <nav
              aria-label="Choose your next task"
              className="grid gap-1 sm:grid-cols-3 lg:grid-cols-1"
            >
              {[
                [
                  '/checker',
                  'Compare browser settings',
                  'Inspect every collector, save a local scan, and compare changes.',
                ],
                [
                  '/ip',
                  'Investigate an IP',
                  'Check another IPv4 or IPv6 address and read the evidence.',
                ],
                [
                  '/playground',
                  'Test an integration',
                  'Use a token, run a request, and copy a working example.',
                ],
              ].map(([href, title, detail]) => (
                <Link
                  key={href}
                  href={href}
                  className="hover:bg-muted rounded-lg p-4"
                >
                  <span className="flex items-center justify-between gap-2 font-semibold">
                    {title}
                    <ArrowRight
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-muted-foreground mt-2 block text-sm leading-6">
                    {detail}
                  </span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
        <section
          id="what-is-creepjs"
          className="section-anchor max-w-3xl space-y-3 pb-4"
        >
          <h2 className="text-xl font-semibold">How to read these checks</h2>
          <p className="text-muted-foreground text-sm leading-7">
            A fingerprint is a snapshot of observable browser values. The share
            of checks that returned a value measures how much could be
            collected; it does not measure identity, uniqueness, or the
            probability of fraud. IP location is approximate, and missing risk
            data stays unknown.
          </p>
          <p className="text-muted-foreground text-sm leading-7">
            The homepage saves no scan history. The checker saves scans in this
            browser and only requests a population comparison when you choose
            it. The SDK and playground can submit a full snapshot with a token.{' '}
            <Link
              href="/privacy"
              className="text-primary underline underline-offset-4"
            >
              Review data handling
            </Link>
            .
          </p>
          <p className="text-muted-foreground text-sm leading-7">
            CreepJS.org is an independent diagnostic and API. It is separate
            from{' '}
            <a
              href="https://github.com/abrahamjuliot/creepjs"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              Abraham Juliot’s CreepJS research project
            </a>
            .
          </p>
          <div className="flex flex-wrap gap-4 text-sm">
            <a
              className="text-primary underline underline-offset-4"
              href="/index.md"
            >
              Read the Markdown guide
            </a>
            <a
              className="text-primary underline underline-offset-4"
              href="/llms.txt"
            >
              Text index for assistants
            </a>
            <Link
              href="/fingerprint"
              className="text-primary underline underline-offset-4"
            >
              Explore all 55 signals
            </Link>
            <Link
              href="/guide/what-is-browser-fingerprinting"
              className="text-primary underline underline-offset-4"
            >
              Understand fingerprinting
            </Link>
            <Link
              href="/docs"
              className="text-primary underline underline-offset-4"
            >
              SDK &amp; API docs
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
