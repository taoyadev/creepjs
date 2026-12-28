'use client';

import { usePathname } from 'next/navigation';
import { Fingerprint, Languages } from 'lucide-react';
import {
  language,
  localePath,
  localeRoute,
  sections,
  type Locale,
  type Section,
} from '@/lib/locales';
import { ThemeToggle } from '@/components/ThemeToggle';

const names = { en: 'English', zh: '简体中文', ru: 'Русский' };
const labels = {
  zh: ['首页', '指纹检测', 'IP 查询', '特征库', '隐私'],
  ru: ['Главная', 'Отпечаток', 'IP-адрес', 'Признаки', 'Приватность'],
};
const menu = { en: 'Language', zh: '语言', ru: 'Язык' };

export function LanguageMenu() {
  const route = localeRoute(usePathname());
  if (!route) return null;
  const { locale, section } = route;
  return (
    <details className="relative">
      <summary
        className="hover:bg-muted flex min-h-10 cursor-pointer list-none items-center gap-1 rounded-md px-2 text-sm font-medium"
        aria-label={menu[locale]}
      >
        <Languages className="h-4 w-4" aria-hidden="true" />
        {names[locale]}
      </summary>
      <ul className="bg-background absolute right-0 z-50 mt-1 w-40 rounded-lg border p-1 shadow-lg">
        {(['en', 'zh', 'ru'] as const).map((key) => (
          <li key={key}>
            <a
              lang={language[key]}
              hrefLang={language[key]}
              href={localePath(key, section)}
              aria-current={key === locale ? 'page' : undefined}
              className="hover:bg-muted aria-[current=page]:text-primary block rounded-md px-3 py-2.5 text-sm"
            >
              {names[key]}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function LocalNavigation({
  locale,
  section,
}: {
  locale: Locale;
  section: Section;
}) {
  return (
    <header
      className="bg-background sticky top-0 z-50 border-b"
      lang={language[locale]}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:px-8">
        <a
          className="inline-flex items-center gap-2 text-xl font-bold"
          href={localePath(locale, '')}
        >
          <Fingerprint size={26} aria-hidden="true" className="text-primary" />
          CreepJS
        </a>
        <div className="flex items-center gap-1">
          <LanguageMenu />
          <ThemeToggle />
        </div>
      </div>
      <nav
        className="mx-auto flex max-w-6xl flex-wrap gap-x-2 px-3 pb-1 sm:gap-x-4 sm:px-7"
        aria-label={locale === 'zh' ? '主导航' : 'Навигация'}
      >
        {sections.map((s, i) => (
          <a
            key={s}
            className="text-muted-foreground hover:text-primary aria-[current=page]:text-primary block px-1 py-2 text-sm font-medium underline-offset-4 aria-[current=page]:underline"
            aria-current={section === s ? 'page' : undefined}
            href={localePath(locale, s)}
          >
            {labels[locale][i]}
          </a>
        ))}
      </nav>
    </header>
  );
}

export function EnglishFooter({ children }: { children: React.ReactNode }) {
  const route = localeRoute(usePathname());
  if (!route || route.locale === 'en') return children;
  return (
    <footer className="border-t px-4 py-6 text-sm">
      <div className="mx-auto flex max-w-5xl flex-wrap gap-4">
        {sections.map((s, i) => (
          <a
            className="hover:underline"
            key={s}
            href={localePath(route.locale, s)}
          >
            {labels[route.locale as Locale][i]}
          </a>
        ))}
        <a href="/docs" hrefLang="en">
          SDK &amp; API (EN)
        </a>
      </div>
    </footer>
  );
}
