export const locales = ['zh', 'ru'] as const;
export type Locale = (typeof locales)[number];
export const language = { en: 'en', zh: 'zh-Hans', ru: 'ru' } as const;
export const sections = [
  '',
  'checker',
  'ip',
  'fingerprint',
  'privacy',
] as const;
export type Section = (typeof sections)[number];
export function localePath(locale: Locale | 'en', section: Section) {
  const base = locale === 'en' ? '' : '/' + locale;
  return (section ? base + '/' + section : base) || '/';
}
export function localeRoute(pathname: string) {
  const path = pathname.replace(/\/$/, '');
  for (const locale of ['en', ...locales] as const) {
    for (const section of sections) {
      if (localePath(locale, section) === (path || '/'))
        return { locale, section };
    }
  }
  return null;
}
export function languagesFor(pathname: string, origin: string) {
  const route = localeRoute(pathname);
  if (!route) return undefined;
  const url = (locale: Locale | 'en') =>
    origin + localePath(locale, route.section);
  return {
    en: url('en'),
    'zh-Hans': url('zh'),
    ru: url('ru'),
    'x-default': url('en'),
  };
}
