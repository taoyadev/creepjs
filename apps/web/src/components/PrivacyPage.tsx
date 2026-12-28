import { Fragment, type ReactNode } from 'react';
import { StructuredData } from '@/components/StructuredData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getMessages } from '@/lib/catalog';
import { language, localePath, type Locale } from '@/lib/locales';
import { SITE_CONFIG, structuredData } from '@/lib/metadata';

const sections = [
  'purpose',
  'data',
  'analytics',
  'partnerships',
  'choices',
] as const;

function PolicySection({
  id,
  title,
  children,
}: {
  id: (typeof sections)[number];
  title: string;
  children: ReactNode;
}) {
  return (
    <Card id={id} className="section-anchor">
      <CardHeader>
        <CardTitle as="h2">{title}</CardTitle>
      </CardHeader>
      <CardContent className="text-muted-foreground space-y-3 leading-relaxed">
        {children}
      </CardContent>
    </Card>
  );
}

// Translations can reorder the links and control names without embedding HTML.
function inline(message: string, slots: Record<string, ReactNode>) {
  return message.split(/\{(\w+)\}/g).map((part, index) => {
    if (index % 2 === 0) return part;
    if (!Object.hasOwn(slots, part))
      throw new Error('Missing policy value: ' + part);
    return <Fragment key={part}>{slots[part]}</Fragment>;
  });
}

export function PrivacyPage({ locale }: { locale: Locale }) {
  const t = getMessages(locale, 'privacy');
  const { enable, clear } = getMessages(locale, 'history');
  const compare = getMessages(locale, 'checker').guideLabels.request;
  const path = localePath(locale, 'privacy');
  const { purpose, data, analytics, partnerships, choices } = t;
  return (
    <>
      <StructuredData
        data={[
          {
            ...structuredData.webPage({
              name: t.title,
              description: t.intro,
              path,
            }),
            inLanguage: language[locale],
          },
          structuredData.breadcrumb([
            { name: t.home, url: SITE_CONFIG.url + localePath(locale, '') },
            { name: t.title, url: SITE_CONFIG.url + path },
          ]),
        ]}
      />
      <div className="from-background to-secondary min-h-screen bg-gradient-to-b [overflow-wrap:anywhere]">
        <div className="container mx-auto max-w-4xl px-4 py-7 md:py-10">
          <header className="mb-10 space-y-3">
            <h1 className="text-3xl font-bold md:text-4xl">{t.title}</h1>
            <p className="text-muted-foreground text-lg leading-relaxed">
              {t.intro}
            </p>
            <p className="text-muted-foreground text-sm">
              {t.site} {SITE_CONFIG.url} • {t.contact}{' '}
              <a
                className="underline"
                href={'mailto:' + SITE_CONFIG.author.email}
              >
                {SITE_CONFIG.author.email}
              </a>
              {' • '}
              <a href="/terms" hrefLang="en" className="underline">
                {t.terms}
              </a>
            </p>
            {locale !== 'en' && (
              <a
                href="/privacy"
                hrefLang="en"
                className="text-primary inline-block py-2 text-sm underline underline-offset-4"
              >
                {t.authoritative}
              </a>
            )}
          </header>
          <nav aria-label={t.sections} className="mb-6 flex flex-wrap gap-2">
            {sections.map((id) => (
              <a
                key={id}
                href={'#' + id}
                className="hover:bg-muted inline-flex min-h-11 items-center rounded-md border px-3 text-sm"
              >
                {t.nav[id]}
              </a>
            ))}
          </nav>
          <div className="space-y-6">
            <PolicySection id="purpose" title={purpose.title}>
              <p>{purpose.overview}</p>
              <p>{purpose.responsibility}</p>
              <p>
                {inline(purpose.terms, {
                  terms: (
                    <a href="/terms" hrefLang="en" className="underline">
                      {purpose.termsLink}
                    </a>
                  ),
                })}
              </p>
            </PolicySection>

            <PolicySection id="data" title={data.title}>
              <p>
                <strong>{data.browserLabel}</strong> {data.browser}
              </p>
              <p>
                <strong>{data.historyLabel}</strong>{' '}
                {inline(data.history, { enable })}
              </p>
              <p>
                <strong>{data.apiLabel}</strong> {data.api}
              </p>
              <ul className="list-disc space-y-2 ps-6">
                <li>{data.tokens}</li>
                <li>{data.counters}</li>
                <li>{data.ip}</li>
              </ul>
              <p>
                <strong>{data.comparisonLabel}</strong>{' '}
                {inline(data.comparison, { compare })}
              </p>
              <p>{data.retention}</p>
            </PolicySection>

            <PolicySection id="analytics" title={analytics.title}>
              <p>
                {inline(analytics.cloudflare, {
                  cookie: <code>cf_clearance</code>,
                })}
              </p>
              <p>{analytics.events}</p>
              <p>{analytics.allowed}</p>
              <ul className="list-disc space-y-2 ps-6">
                <li>{analytics.name}</li>
                <li>{inline(analytics.path, { query: <code>?q=</code> })}</li>
                <li>{analytics.labels}</li>
              </ul>
              <ul className="list-disc space-y-2 ps-6">
                <li>{analytics.excluded}</li>
                <li>{analytics.identifiers}</li>
                <li>{analytics.optOut}</li>
              </ul>
              <p>{analytics.consent}</p>
            </PolicySection>

            <PolicySection id="partnerships" title={partnerships.title}>
              <p>{partnerships.listings}</p>
              <p>{partnerships.deduplication}</p>
              <p>{partnerships.links}</p>
            </PolicySection>

            <PolicySection id="choices" title={choices.title}>
              <p>{choices.scan}</p>
              <p>
                {inline(choices.clear, {
                  enable,
                  clear,
                  history: (
                    <a
                      href={localePath(locale, 'checker') + '#history'}
                      className="underline"
                    >
                      {choices.history}
                    </a>
                  ),
                })}
              </p>
              <p>{choices.sharing}</p>
              <p>{choices.review}</p>
              <p>
                {inline(choices.more, {
                  docs: (
                    <a href="/docs" hrefLang="en" className="underline">
                      {choices.docs}
                    </a>
                  ),
                  guide: (
                    <a
                      href="/guide/what-is-browser-fingerprinting"
                      hrefLang="en"
                      className="underline"
                    >
                      {choices.guide}
                    </a>
                  ),
                })}
              </p>
            </PolicySection>
          </div>
        </div>
      </div>
    </>
  );
}
