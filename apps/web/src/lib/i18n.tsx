'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { localeRoute, registry, type Locale } from './locales';
import type { Catalog } from './messages';

const Context = createContext<{ locale: Locale; messages: Partial<Catalog> }>({
  locale: 'en',
  messages: {},
});

export function MessagesProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: Partial<Catalog>;
  children: ReactNode;
}) {
  const parent = useContext(Context);
  return (
    <Context.Provider
      value={{ locale, messages: { ...parent.messages, ...messages } }}
    >
      {children}
    </Context.Provider>
  );
}

// The root Next layout has no route parameters. Only this small common
// vocabulary is shared by all documents, including English-only pages.
export function ShellProvider({
  shells,
  children,
}: {
  shells: Partial<Record<Locale, Catalog['shell']>>;
  children: ReactNode;
}) {
  const locale = localeRoute(usePathname())?.locale ?? 'en';
  return (
    <MessagesProvider locale={locale} messages={{ shell: shells[locale] }}>
      {children}
    </MessagesProvider>
  );
}

export function useLocale() {
  const { locale } = useContext(Context);
  return { locale, ...registry[locale] };
}
export function useMessages<K extends keyof Catalog>(
  namespace: K,
  english: Catalog[K]
): Catalog[K] {
  return useContext(Context).messages[namespace] ?? english;
}
