import { SignalLibrary } from '@/components/SignalLibrary';
import { StructuredData } from '@/components/StructuredData';
import { getMessages } from '@/lib/catalog';
import {
  language,
  localeCodesFor,
  localePath,
  registry,
  type Locale,
} from '@/lib/locales';
import { interpolate } from '@/lib/messages';
import { structuredData } from '@/lib/metadata';
import { FINGERPRINT_TECHNIQUES, absoluteUrl } from '@/lib/seo-routes';

export function SignalIndexPage({ locale }: { locale: Locale }) {
  const t = getMessages(locale, 'signals');
  const path = localePath(locale, 'fingerprint');
  // Only searchable names cross language boundaries. Descriptions stay in
  // the active catalog and English article URLs stay canonical.
  const catalogs = localeCodesFor('fingerprint')
    .filter((code) => code !== locale && code !== 'en')
    .map((code) => getMessages(code, 'signals'));
  const techniques = FINGERPRINT_TECHNIQUES.map(({ slug, category }) => ({
    slug,
    category,
    aliases: catalogs.flatMap((messages) => [
      messages.items[slug].name,
      messages.categories[category],
    ]),
  }));

  return (
    <>
      <StructuredData
        data={[
          {
            ...structuredData.collectionPage({
              name: t.title,
              description: t.description,
              path,
            }),
            inLanguage: language[locale],
          },
          structuredData.breadcrumb([
            { name: t.home, url: absoluteUrl(localePath(locale, '')) },
            { name: t.breadcrumb, url: absoluteUrl(path) },
          ]),
          structuredData.itemList(
            techniques.map(({ slug }) => ({
              ...t.items[slug],
              url: absoluteUrl(`/fingerprint/${slug}`),
            }))
          ),
        ]}
      />

      <div className="container mx-auto max-w-6xl space-y-5 px-4 py-7 [overflow-wrap:anywhere] md:px-8 md:py-10">
        <header className="max-w-3xl space-y-2">
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            {t.title}
          </h1>
          <p className="text-muted-foreground leading-7">
            {interpolate(t.intro, {
              total: techniques.length.toLocaleString(registry[locale].format),
            })}
          </p>
        </header>
        <SignalLibrary techniques={techniques} />
      </div>
    </>
  );
}
