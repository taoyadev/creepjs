import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { StructuredData } from '@/components/StructuredData';
import { BrowserCheck } from '@/components/localized/BrowserCheck';
import { SignalIndex } from '@/components/localized/SignalIndex';
import { IpCheck } from '@/components/localized/IpCheck';
import {
  generateMetadata as pageMetadata,
  structuredData,
} from '@/lib/metadata';
import copy from '@/lib/locale-copy.json';
import {
  language,
  localePath,
  localeRoute,
  locales,
  sections,
  type Section,
} from '@/lib/locales';

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((locale) =>
    sections.map((section) => ({ locale, section: section ? [section] : [] }))
  );
}
type Props = { params: Promise<{ locale: string; section?: string[] }> };
async function details(params: Props['params']) {
  const { locale: code, section: segments = [] } = await params;
  const path = '/' + [code, ...segments].join('/');
  const route = localeRoute(path);
  if (!route || route.locale === 'en') notFound();
  const { locale, section } = route;
  const t = copy[locale];
  const labels: Record<Section, [string, string]> = {
    '': [t.homeTitle, t.homeIntro],
    checker: [t.checkerTitle, t.checkerIntro],
    ip: [t.ipTitle, t.ipIntro],
    fingerprint: [t.signalsTitle, t.signalsIntro],
    privacy: [t.privacyTitle, t.privacyIntro],
  };
  return {
    path,
    locale,
    section,
    t,
    labels,
    title: labels[section][0],
    description: labels[section][1],
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title, description, path } = await details(params);
  return pageMetadata({ title, description, path });
}

export default async function LocalizedPage({ params }: Props) {
  const { path, locale, section, t, labels, title, description } =
    await details(params);
  const scan = section === '' || section === 'checker';
  const schema = structuredData.webPage({ name: title, description, path });
  const info =
    section === 'privacy'
      ? [t.local, t.network, t.history, t.compare, t.ipPrivacy, t.sdk, t.events]
      : section === 'checker'
        ? [t.example, t.limits, t.error, t.history, t.sdk]
        : section === 'ip'
          ? [t.ipPrivacy]
          : [t.local];
  return (
    <div
      lang={language[locale]}
      className="mx-auto w-full max-w-5xl space-y-7 px-4 py-7 [overflow-wrap:anywhere] sm:px-8 sm:py-10"
    >
      <StructuredData data={{ ...schema, inLanguage: language[locale] }} />
      <header className="max-w-3xl space-y-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="leading-7">{description}</p>
        {scan && (
          <>
            <p className="text-muted-foreground text-sm leading-6">
              {t.network}{' '}
              <a
                className="text-primary underline"
                href={localePath(locale, 'privacy')}
              >
                {t.privacy}
              </a>
            </p>
            <noscript>
              <p>{t.noJs}</p>
            </noscript>
          </>
        )}
      </header>
      {scan && <BrowserCheck locale={locale} compact={section === ''} />}
      {section === 'ip' && <IpCheck locale={locale} />}
      {section === 'fingerprint' && <SignalIndex locale={locale} />}
      <section className="max-w-3xl space-y-3 border-t pt-6">
        <h2 className="text-xl font-semibold">
          {section === 'checker'
            ? t.stats
            : section === 'privacy'
              ? t.more
              : t.how}
        </h2>
        {info.map((text, i) => (
          <p
            className={
              section === 'checker' && i === 0
                ? 'border-primary bg-primary/5 rounded-r-md border-l-4 p-4 text-sm leading-6'
                : 'text-muted-foreground text-sm leading-6'
            }
            key={text}
          >
            {text}
          </p>
        ))}
        <p className="text-muted-foreground text-sm leading-6">{t.about}</p>
        <a
          href={localePath('en', section)}
          hrefLang="en"
          className="text-primary inline-block py-1 text-sm underline underline-offset-4"
        >
          {section === 'privacy' ? t.privacyLink : t.english}
        </a>
      </section>
      <nav aria-label={t.choices} className="grid gap-3 sm:grid-cols-2">
        {sections
          .filter((key) => key !== section && key !== '')
          .map((key) => (
            <a
              key={key}
              className="hover:bg-muted flex items-center justify-between gap-3 rounded-xl border px-4 py-3 font-medium"
              href={localePath(locale, key)}
            >
              {labels[key][0]}
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          ))}
      </nav>
    </div>
  );
}
