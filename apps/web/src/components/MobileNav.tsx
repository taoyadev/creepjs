'use client';

import { useLocale, useMessages } from '@/lib/i18n';
import { localePath, localeRoute } from '@/lib/locales';
import en from '@/messages/en/shell.json';
import React, { useState } from 'react';
import {
  Menu,
  Home,
  FileText,
  Code,
  Fingerprint,
  Shield,
  Waypoints,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { DIRECTORY_LISTED } from '@/lib/proxy-providers';
import { trackEvent } from '@/lib/analytics';
import { ThemeToggle } from '@/components/ThemeToggle';

interface MobileNavProps {
  currentPage?:
    | 'home'
    | 'checker'
    | 'fingerprint'
    | 'docs'
    | 'playground'
    | 'proxy-providers'
    | 'ip';
}

export const navItems = [
  { href: '/', icon: Home, page: 'home' },
  { href: '/checker', icon: Fingerprint, page: 'checker' },
  { href: '/ip', icon: Shield, page: 'ip' },
  {
    href: '/fingerprint',
    icon: Waypoints,
    page: 'fingerprint',
  },
  { href: '/docs', icon: FileText, page: 'docs' },
  {
    href: '/playground',
    icon: Code,
    page: 'playground',
  },
  ...(DIRECTORY_LISTED
    ? [
        {
          href: '/proxy-providers',
          icon: Waypoints,
          page: 'proxy-providers',
        } as const,
      ]
    : []),
] as const;

export function useNavigation() {
  const { locale } = useLocale();
  const t = useMessages('shell', en);
  const items = navItems.map((item) => {
    const route = localeRoute(item.href);
    const href = route ? localePath(locale, route.section) : item.href;
    const english = locale !== 'en' && href === item.href;
    return {
      ...item,
      href,
      label: t.nav[item.page] + (english ? ' (EN)' : ''),
      english,
    };
  });
  return { items, t, locale };
}

/**
 * Mobile navigation built on the Sheet (Radix Dialog) primitive so focus
 * trapping, Escape handling, aria-expanded, and focus return come from the
 * a11y primitive instead of a hand-rolled overlay.
 */
export function MobileNav({ currentPage }: MobileNavProps) {
  const { items, t } = useNavigation();
  const [open, setOpen] = useState(false);

  React.useEffect(() => {
    const desktop = window.matchMedia(
      DIRECTORY_LISTED ? '(min-width: 1280px)' : '(min-width: 1024px)'
    );
    const closeAtDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };

    desktop.addEventListener('change', closeAtDesktop);
    return () => desktop.removeEventListener('change', closeAtDesktop);
  }, []);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={DIRECTORY_LISTED ? 'xl:hidden' : 'lg:hidden'}
          aria-label={t.open}
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-72 overflow-y-auto">
        <SheetTitle className="sr-only">{t.navigation}</SheetTitle>
        <SheetDescription className="sr-only">{t.guide}</SheetDescription>
        <nav className="mt-6 flex flex-col space-y-2">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.page;

            return (
              <Button
                key={item.href}
                asChild
                variant={isActive ? 'default' : 'ghost'}
                className="w-full justify-start whitespace-normal text-start"
              >
                <a
                  href={item.href}
                  hrefLang={item.english ? 'en' : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    setOpen(false);
                    if (item.page === 'proxy-providers')
                      trackEvent('link_clicked', {
                        label: 'proxy-providers',
                        section: 'navigation',
                      });
                  }}
                >
                  <Icon aria-hidden="true" className="mr-2 h-4 w-4" />
                  {item.label}
                </a>
              </Button>
            );
          })}

          <div className="border-t pt-4">
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-sm font-medium">{t.theme}</span>
              <ThemeToggle />
            </div>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
