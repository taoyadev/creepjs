'use client';

import { usePathname } from 'next/navigation';
import { LocalNavigation } from './localized/Navigation';
import { localeRoute } from '@/lib/locales';
import { Header } from '@/components/Header';

export function DynamicHeader() {
  const pathname = usePathname();
  const route = localeRoute(pathname);
  if (route && route.locale !== 'en')
    return <LocalNavigation locale={route.locale} section={route.section} />;

  // Determine current page based on pathname
  let currentPage:
    | 'home'
    | 'checker'
    | 'fingerprint'
    | 'docs'
    | 'playground'
    | 'proxy-providers'
    | 'ip'
    | undefined;

  if (pathname === '/') {
    currentPage = 'home';
  } else if (pathname.startsWith('/checker')) {
    currentPage = 'checker';
  } else if (pathname.startsWith('/fingerprint')) {
    currentPage = 'fingerprint';
  } else if (pathname.startsWith('/docs')) {
    currentPage = 'docs';
  } else if (pathname.startsWith('/playground')) {
    currentPage = 'playground';
  } else if (pathname === '/proxy-providers') {
    currentPage = 'proxy-providers';
  } else if (pathname.startsWith('/ip')) {
    currentPage = 'ip';
  }

  return <Header currentPage={currentPage} />;
}
