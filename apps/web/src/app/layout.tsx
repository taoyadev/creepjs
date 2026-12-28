import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { defaultMetadata, structuredData } from '@/lib/metadata';
import { StructuredData } from '@/components/StructuredData';
import { CloudflareAnalytics } from '@/components/Analytics';
import { ThemeProvider } from '@/components/ThemeProvider';
import { Notifications, PWARegister } from '@/components/PWARegister';
import { Footer } from '@/components/Footer';
import { DynamicHeader } from '@/components/DynamicHeader';
import { ShellProvider } from '@/lib/i18n';
import { getMessages } from '@/lib/catalog';
import { localeCodes, localeCodesFor, registry, sections } from '@/lib/locales';
import { ShellText } from '@/components/ShellText';
import { FEATURED_FINGERPRINT_SLUGS } from '@/lib/seo-routes';
import { ThemeScript } from '@/components/ThemeScript';
import { SponsorRail } from '@/components/partners/SponsorRails';

// Self-hosted Inter (variable, latin subset): no build-time or runtime
// dependency on Google Fonts — privacy-first and deterministic builds.
const inter = localFont({
  src: '../fonts/inter-latin-variable.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
});

// Use comprehensive metadata configuration
export const metadata: Metadata = defaultMetadata;

// Export viewport configuration (Next.js 15+)
export { viewport } from './viewport';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const shells = Object.fromEntries(
    localeCodes
      .filter((locale) =>
        sections.some((section) => registry[locale].routes[section] === 'live')
      )
      .map((locale) => [locale, getMessages(locale, 'shell')])
  );
  // Only the four link labels are shared across pages, not the signal library.
  const featured = FEATURED_FINGERPRINT_SLUGS.slice(0, 4).map((slug) => ({
    slug,
    names: Object.fromEntries(
      localeCodesFor('fingerprint').map((locale) => [
        locale,
        getMessages(locale, 'signals').items[slug].name,
      ])
    ),
  }));
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
        {/* Site-wide JSON-LD only; pages emit their own WebApplication or
            WebPage, so repeating one here would describe each page twice. */}
        <StructuredData
          data={[structuredData.organization(), structuredData.website()]}
        />
        {/* Favicons and PWA Manifest */}
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        <link rel="preconnect" href="https://api.creepjs.org" />
        <link rel="dns-prefetch" href="https://api.creepjs.org" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="apple-mobile-web-app-title" content="CreepJS" />
      </head>
      <body className={inter.className}>
        <ThemeProvider>
          <ShellProvider shells={shells}>
            <div className="flex min-h-screen flex-col">
              <a href="#main-content" className="skip-link">
                <ShellText name="skip" />
              </a>
              {/* Global Header - Loads First */}
              <DynamicHeader />

              {/* Sponsor rails only appear at 1440px+, beside the page. */}
              <div className="flex min-w-0 flex-1 min-[1440px]:gap-6 min-[1440px]:px-4">
                {/* App Router preserves route-level loading boundaries. Keep the
                  server-rendered page shell mounted while client islands suspend. */}
                <main
                  id="main-content"
                  tabIndex={-1}
                  className="min-w-0 flex-1"
                >
                  <noscript>
                    <p className="container mx-auto border-b px-4 py-3 text-sm">
                      <ShellText name="noJS" />
                    </p>
                  </noscript>
                  {children}
                </main>
                <SponsorRail side="left" />
                <SponsorRail side="right" />
              </div>

              {/* Global Footer - Loads First */}
              <Footer featured={featured} />
            </div>
            {/* Toast notifications */}
            <Notifications />
            {/* PWA Registration */}
            <PWARegister />
          </ShellProvider>
        </ThemeProvider>
        {/* Cloudflare Web Analytics - Privacy-first, no cookies */}
        <CloudflareAnalytics />
      </body>
    </html>
  );
}
