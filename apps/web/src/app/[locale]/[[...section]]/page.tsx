import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CheckerPage } from '@/components/CheckerPage';
import { HomePage } from '@/components/HomePage';
import { IpPage } from '@/components/IpPage';
import { SignalIndexPage } from '@/components/SignalIndexPage';
import { PrivacyPage } from '@/components/PrivacyPage';
import { StructuredData } from '@/components/StructuredData';
import { getMessages, routeMessages } from '@/lib/catalog';
import { MessagesProvider } from '@/lib/i18n';
import { localeRoute, registry, translatedRoutes } from '@/lib/locales';
import {
  generateMetadata as pageMetadata,
  structuredData,
  SITE_CONFIG,
} from '@/lib/metadata';

export const dynamicParams = false;

export function generateStaticParams() {
  return translatedRoutes.map(({ locale, section }) => ({
    locale: registry[locale].segment,
    section: section ? [section] : [],
  }));
}

type Props = { params: Promise<{ locale: string; section?: string[] }> };
async function details(params: Props['params']) {
  const { locale: segment, section: parts = [] } = await params;
  const path = '/' + [segment, ...parts].join('/');
  const route = localeRoute(path);
  if (!route || route.locale === 'en') notFound();
  const { locale, section } = route;
  return { ...getMessages(locale, 'meta')[section], locale, section, path };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title, description, path } = await details(params);
  return pageMetadata({ title, description, path });
}

const pages = {
  '': HomePage,
  checker: CheckerPage,
  ip: IpPage,
  fingerprint: SignalIndexPage,
  privacy: PrivacyPage,
};

export default async function LocalizedPage({ params }: Props) {
  const { locale, section, path, title, description } = await details(params);
  const Page = pages[section];
  const info = { name: title, description, path };
  return (
    <MessagesProvider locale={locale} messages={routeMessages(locale, section)}>
      {(section === 'checker' || section === 'ip') && (
        <StructuredData
          data={[
            ...(section === 'checker' ? [structuredData.webPage(info)] : []),
            structuredData.webApplication(info),
            structuredData.breadcrumb([
              {
                name: getMessages(locale, 'shell').nav.home,
                url: SITE_CONFIG.url + '/' + registry[locale].segment,
              },
              { name: title, url: SITE_CONFIG.url + path },
            ]),
          ].map((item) => ({ ...item, inLanguage: registry[locale].lang }))}
        />
      )}
      <Page locale={locale} />
    </MessagesProvider>
  );
}
