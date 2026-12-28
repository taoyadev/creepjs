'use client';

import { Languages } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { collectorTabs } from '@creepjs/core/manifest';
import {
  localeCodesFor,
  localePath,
  registry,
  localeRoute,
  type Locale,
  type Section,
} from '@/lib/locales';
import { useMessages } from '@/lib/i18n';
import en from '@/messages/en/shell.json';

const fragments: Record<Section, readonly string[]> = {
  '': ['home-scan-title', 'home-fingerprint-id', 'what-is-creepjs'],
  checker: [
    'scan',
    'collector-results',
    'trust',
    'population',
    'history',
    'export-report',
    'what-does-the-checker-report',
    'comparison-guide',
    'comparison-guide-title',
    'signals',
    'how-it-works',
    'privacy',
  ],
  ip: ['batch', 'ip-address', 'how-ip-risk-is-scored'],
  fingerprint: ['signal-search', 'signal-category', 'signal-count'],
  privacy: ['purpose', 'data', 'analytics', 'partnerships', 'choices'],
};

export function languageDestination(
  locale: Locale,
  section: Section,
  source: URL
) {
  const params = new URLSearchParams();
  const tab = source.searchParams.get('tab');
  if (
    section === 'checker' &&
    tab &&
    collectorTabs.some((item) => item.key === tab)
  )
    params.set('tab', tab);
  const category = source.searchParams.get('category');
  if (
    section === 'fingerprint' &&
    category &&
    /^(Accessibility|Audio|Browser|Graphics|Hardware|Network|Privacy|System)$/.test(
      category
    )
  )
    params.set('category', category);
  const hash = fragments[section].includes(source.hash.slice(1))
    ? source.hash
    : '';
  return (
    localePath(locale, section) +
    (params.size ? '?' + params.toString() : '') +
    hash
  );
}

export function LanguageMenu() {
  const route = localeRoute(usePathname());
  const t = useMessages('shell', en);
  if (!route) return null;
  const { locale, section } = route;
  return (
    <details
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }}
    >
      <summary
        className="hover:bg-muted flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-md px-2 text-sm font-medium"
        aria-label={t.language + ' · ' + registry[locale].nativeName}
      >
        <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="max-w-28 truncate max-[365px]:sr-only">
          {registry[locale].nativeName}
        </span>
      </summary>
      <ul className="bg-background absolute end-0 z-50 mt-1 w-40 rounded-lg border p-1 shadow-lg">
        {localeCodesFor(section).map((code) => {
          const { lang, nativeName } = registry[code];
          function sync(link: HTMLAnchorElement) {
            link.href = languageDestination(
              code,
              section,
              new URL(window.location.href)
            );
          }
          return (
            <li key={code}>
              <a
                lang={lang}
                hrefLang={lang}
                href={localePath(code, section)}
                referrerPolicy="no-referrer"
                onFocus={(e) => sync(e.currentTarget)}
                onPointerDown={(e) => sync(e.currentTarget)}
                onClick={(e) => sync(e.currentTarget)}
                aria-current={code === locale ? 'page' : undefined}
                className="hover:bg-muted aria-[current=page]:text-primary block rounded-md px-3 py-2.5 text-sm [overflow-wrap:anywhere]"
              >
                {nativeName}
              </a>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
