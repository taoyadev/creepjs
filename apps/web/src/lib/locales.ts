import config from './locale-registry.json';

export const sections = [
  '',
  'checker',
  'ip',
  'fingerprint',
  'privacy',
] as const;
export type Section = (typeof sections)[number];
export type Locale = keyof typeof config;
export type Readiness = 'missing' | 'draft' | 'reviewed' | 'live';
interface LocaleDetails {
  segment: string;
  lang: string;
  format: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  routes: Record<Section, Readiness>;
}

function defineLocale(entry: typeof config.en): LocaleDetails {
  const { segment, lang, format, nativeName, dir, routes } = entry;
  if (
    (dir !== 'ltr' && dir !== 'rtl') ||
    !nativeName.trim() ||
    (segment && !/^[a-z][a-z0-9-]*$/.test(segment)) ||
    Intl.getCanonicalLocales(lang).length !== 1 ||
    Intl.getCanonicalLocales(format).length !== 1 ||
    sections.some(
      (key) => !['missing', 'draft', 'reviewed', 'live'].includes(routes[key])
    ) ||
    Object.keys(routes).length !== sections.length
  )
    throw new Error('Invalid locale: ' + lang);
  return {
    segment,
    lang,
    format,
    nativeName,
    dir,
    routes: routes as LocaleDetails['routes'],
  };
}

export const localeCodes = Object.keys(config) as Locale[];
export const registry = Object.fromEntries(
  localeCodes.map((code) => [code, defineLocale(config[code])])
) as Record<Locale, LocaleDetails>;
export const language = Object.fromEntries(
  localeCodes.map((code) => [code, registry[code].lang])
) as Record<Locale, string>;
export function localeCodesFor(section: Section) {
  return localeCodes.filter(
    (code) => registry[code].routes[section] === 'live'
  );
}
export function localePath(locale: Locale, section: Section) {
  const segment =
    registry[locale].routes[section] === 'live' ? registry[locale].segment : '';
  return '/' + [segment, section].filter(Boolean).join('/');
}
export const translatedRoutes = sections.flatMap((section) =>
  localeCodesFor(section)
    .filter((locale) => locale !== 'en')
    .map((locale) => ({ locale, section }))
);
export function localeRoute(pathname: string) {
  const path = pathname.replace(/\/$/, '') || '/';
  for (const section of sections) {
    for (const locale of localeCodesFor(section)) {
      if (localePath(locale, section) === path) return { locale, section };
    }
  }
  return null;
}
export function languagesFor(pathname: string, origin: string) {
  const route = localeRoute(pathname);
  if (!route) return undefined;
  const url = (code: Locale) => origin + localePath(code, route.section);
  return {
    ...Object.fromEntries(
      localeCodesFor(route.section).map((code) => [language[code], url(code)])
    ),
    'x-default': url('en'),
  };
}
