'use client';

import { usePathname } from 'next/navigation';
import { localeRoute } from '@/lib/locales';
import { Header } from './Header';
import { navItems } from './MobileNav';

export function DynamicHeader() {
  const path = usePathname();
  const route = localeRoute(path);
  const section = route ? route.section : path.split('/')[1];
  const currentPage = navItems.find(
    (item) => item.href === '/' + section
  )?.page;
  return <Header currentPage={currentPage} />;
}
