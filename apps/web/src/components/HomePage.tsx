import { ArrowRight } from 'lucide-react';
import { getMessages } from '@/lib/catalog';
import { language, localePath, type Locale } from '@/lib/locales';
import { interpolate } from '@/lib/messages';
import { SITE_CONFIG, structuredData } from '@/lib/metadata';
import { FINGERPRINT_TECHNIQUES } from '@/lib/seo-routes';
import { StructuredData } from '@/components/StructuredData';
import { HomeFingerprintScan } from '@/components/home/HomeFingerprintScan';
import { LiveIpCard } from '@/components/home/LiveIpCard';

export function HomePage({ locale }: { locale: Locale }) {
  const t = getMessages(locale, 'home');
  const path = localePath(locale, '');
  const privacy = localePath(locale, 'privacy');
  const application = structuredData.webApplication({
    name: t.application,
    description: t.description,
    path,
  });

  return (
    <>
      <StructuredData
        data={[
          {
            ...structuredData.webPage({
              name: t.application,
              description: t.description,
              path,
            }),
            inLanguage: language[locale],
            mainEntity: { '@id': application['@id'] },
          },
          { ...application, inLanguage: language[locale] },
          structuredData.breadcrumb([
            { name: t.home, url: SITE_CONFIG.url + path },
          ]),
        ]}
      />
      <div className="container mx-auto max-w-6xl space-y-8 px-4 py-6 [overflow-wrap:anywhere] md:px-8 md:py-10">
        <header className="max-w-3xl space-y-3">
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            {t.title}
          </h1>
          <p className="text-muted-foreground leading-7">{t.intro}</p>
          <p className="text-muted-foreground text-sm leading-6">
            {t.disclosure}{' '}
            <a
              href={privacy + '#data'}
              className="text-primary underline underline-offset-4"
            >
              {t.handling}
            </a>
          </p>
        </header>
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="live-only min-w-0">
            <HomeFingerprintScan />
          </div>
          <div className="grid min-w-0 gap-5">
            <div className="live-only min-w-0">
              <LiveIpCard />
            </div>
            <nav
              aria-label={t.tasks}
              className="grid gap-1 sm:grid-cols-3 lg:grid-cols-1"
            >
              {[
                [localePath(locale, 'checker'), t.compare, t.compareDetail],
                [localePath(locale, 'ip'), t.investigate, t.investigateDetail],
                ['/playground', t.integration, t.integrationDetail],
              ].map(([href, title, detail]) => (
                <a
                  key={href}
                  href={href}
                  hrefLang={href === '/playground' ? 'en' : undefined}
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
                </a>
              ))}
            </nav>
          </div>
        </div>
        <section
          id="what-is-creepjs"
          className="section-anchor max-w-3xl space-y-3 pb-4"
        >
          <h2 className="text-xl font-semibold">{t.interpret}</h2>
          <p className="text-muted-foreground text-sm leading-7">{t.limits}</p>
          <p className="text-muted-foreground text-sm leading-7">
            {t.history}{' '}
            <a
              href={privacy}
              className="text-primary underline underline-offset-4"
            >
              {t.review}
            </a>
          </p>
          <p className="text-muted-foreground text-sm leading-7">
            {t.independent}{' '}
            <a
              href="https://github.com/abrahamjuliot/creepjs"
              target="_blank"
              rel="noreferrer"
              hrefLang="en"
              className="underline underline-offset-4"
            >
              {t.research}
            </a>
          </p>
          <div className="flex flex-wrap gap-4 text-sm">
            {[
              ['/index.md', t.markdown, 'en'],
              ['/llms.txt', t.assistants, 'en'],
              [
                localePath(locale, 'fingerprint'),
                interpolate(t.library, {
                  count: FINGERPRINT_TECHNIQUES.length,
                }),
                language[locale],
              ],
              ['/guide/what-is-browser-fingerprinting', t.guide, 'en'],
              ['/docs', t.docs, 'en'],
            ].map(([href, label, lang]) => (
              <a
                key={href}
                href={href}
                hrefLang={lang}
                className="text-primary underline underline-offset-4"
              >
                {label}
              </a>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
