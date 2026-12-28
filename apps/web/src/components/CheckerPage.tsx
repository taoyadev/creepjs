import { collectorManifest, type CollectorManifestEntry } from '@creepjs/core';
import { CheckerApp } from '@/components/checker/CheckerApp';
import { CheckerSectionNav } from '@/components/checker/CheckerSectionNav';
import { getMessages } from '@/lib/catalog';
import { GUIDE_DATE } from '@/lib/comparison-guide';
import { localePath, registry, type Locale } from '@/lib/locales';
import { interpolate } from '@/lib/messages';

// Accessibility preferences groups other checks for presentation only.
const checks = collectorManifest.filter(
  ({ key }) => key !== 'accessibilityPreferences'
);
const categories = [
  'graphics',
  'hardware',
  'browser',
  'system',
  'audio',
  'accessibility',
  'privacy',
  'network',
] as const satisfies ReadonlyArray<CollectorManifestEntry['category']>;
const topics = [
  'local',
  'request',
  'sample',
  'limits',
  'recovery',
  'sdk',
] as const;

export function CheckerPage({ locale }: { locale: Locale }) {
  const t = getMessages(locale, 'checker');
  const format = registry[locale].format;
  return (
    <div className="bg-background [overflow-wrap:anywhere]">
      <header className="container mx-auto max-w-7xl space-y-2 px-4 py-6 md:px-8">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          {t.title}
        </h1>
        <p className="text-muted-foreground max-w-3xl text-sm leading-6">
          {t.intro}
        </p>
        <p className="text-muted-foreground max-w-3xl text-sm leading-6">
          {t.disclosure}{' '}
          <a
            className="text-primary underline underline-offset-4"
            href="#privacy"
          >
            {t.data}
          </a>
        </p>
        <a
          className="text-primary inline-block text-sm font-medium underline underline-offset-4"
          href="#comparison-guide"
        >
          {t.guideLink}
        </a>
      </header>
      <CheckerSectionNav />
      <div className="container mx-auto max-w-7xl space-y-8 px-4 py-5 md:px-8 [&_.section-anchor]:scroll-mt-32">
        <section
          id="scan"
          className="live-only section-anchor"
          aria-label={t.live}
        >
          <CheckerApp />
        </section>
        <section
          id="what-does-the-checker-report"
          className="section-anchor max-w-3xl space-y-3 border-t pt-6"
        >
          <h2 className="text-xl font-bold">{t.reportTitle}</h2>
          <p className="text-muted-foreground text-sm leading-7">{t.report}</p>
        </section>
        <section
          id="comparison-guide"
          aria-labelledby="comparison-guide-title"
          className="section-anchor max-w-3xl space-y-4 border-t pt-6"
        >
          <h2 id="comparison-guide-title" className="text-xl font-semibold">
            {t.guideTitle}
          </h2>
          <p className="border-primary bg-primary/5 rounded-e-lg border-s-4 px-4 py-3 text-sm leading-6">
            {t.guide.example}
          </p>
          <dl className="space-y-3 text-sm leading-6">
            {topics.map((topic) => (
              <div key={topic}>
                <dt className="font-semibold">{t.guideLabels[topic]}</dt>
                <dd className="text-muted-foreground">{t.guide[topic]}</dd>
              </div>
            ))}
          </dl>
          <p className="text-muted-foreground text-sm leading-6">
            {t.guide.permission}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <a
              className="text-primary underline underline-offset-4"
              href="/checker.md"
              hrefLang="en"
            >
              {t.markdown}
            </a>
            <a
              className="text-primary underline underline-offset-4"
              href="/docs#api"
              hrefLang="en"
            >
              {t.docs}
            </a>
            <span className="text-muted-foreground">
              {t.updated}{' '}
              <time dateTime={GUIDE_DATE}>
                {new Date(GUIDE_DATE).toLocaleDateString(format, {
                  dateStyle: 'long',
                  timeZone: 'UTC',
                })}
              </time>
            </span>
          </div>
        </section>
        <section id="signals" className="section-anchor space-y-4">
          <h2 className="text-xl font-bold">{t.checked}</h2>
          <p className="text-muted-foreground text-sm">
            {interpolate(t.inventory, {
              checks: checks.length.toLocaleString(format),
              categories: categories.length.toLocaleString(format),
            })}
          </p>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <div key={category} className="space-y-1">
                <dt className="text-sm font-semibold">
                  {t.categories[category].label}
                </dt>
                <dd className="text-muted-foreground text-sm leading-6">
                  {t.categories[category].description}
                </dd>
              </div>
            ))}
          </dl>
          <a
            href={localePath(locale, 'fingerprint')}
            className="text-primary inline-flex min-h-11 items-center text-sm underline underline-offset-4"
          >
            {t.browse}
          </a>
        </section>
        <section
          id="how-it-works"
          className="section-anchor max-w-3xl space-y-3 border-t pt-6"
        >
          <h2 className="text-xl font-bold">{t.methodTitle}</h2>
          <p className="text-muted-foreground text-sm leading-7">{t.method}</p>
        </section>
        <section
          id="privacy"
          className="section-anchor max-w-3xl space-y-3 border-t py-6"
        >
          <h2 className="text-xl font-bold">{t.privacyTitle}</h2>
          <p className="text-muted-foreground text-sm leading-7">{t.privacy}</p>
          <p className="text-muted-foreground text-sm leading-7">
            {t.historyNotice}{' '}
            <a
              href={localePath(locale, 'privacy')}
              className="text-primary underline underline-offset-4"
            >
              {t.policy}
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
