'use client';

import { Github, Mail } from 'lucide-react';
import { useLocale, useMessages } from '@/lib/i18n';
import { localePath, localeRoute } from '@/lib/locales';
import en from '@/messages/en/shell.json';

export function Footer({
  featured,
}: {
  featured: Array<{ slug: string; names: Record<string, string> }>;
}) {
  const { locale } = useLocale();
  const t = useMessages('shell', en);
  const github = 'https://github.com/taoyadev/creepjs';
  const groups = [
    [
      t.product,
      [
        ['/checker', t.nav.checker],
        ['/docs', t.documentation],
        ['/ip', t.ipTool],
        ['/playground', t.playground],
      ],
    ],
    [
      t.resources,
      [
        [github, 'CreepJS'],
        ['/docs#api', t.api],
        ['/guide/what-is-browser-fingerprinting', t.fingerprintGuide],
        ['/fingerprint', t.signals],
        ['/privacy', t.privacy],
        ['/terms', t.terms],
      ],
    ],
    [
      t.featured,
      featured.map(
        ({ slug, names }) =>
          ['/fingerprint/' + slug, names[locale] ?? names.en] as const
      ),
    ],
  ] as const;
  return (
    <footer className="bg-background border-t [overflow-wrap:anywhere]">
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">CreepJS</h3>
            <p className="text-muted-foreground text-sm">{t.about}</p>
          </div>
          {groups.map(([heading, links]) => (
            <div key={heading} className="space-y-3">
              <h3 className="text-sm font-semibold">{heading}</h3>
              <ul className="space-y-2 text-sm">
                {links.map(([original, label]) => {
                  const route = localeRoute(original);
                  const href = route
                    ? localePath(locale, route.section)
                    : original;
                  const english = locale !== 'en' && original === href;
                  return (
                    <li key={href}>
                      <a
                        className="text-muted-foreground hover:text-foreground transition-colors"
                        href={href}
                        hrefLang={english ? 'en' : undefined}
                        {...(href === github
                          ? { target: '_blank', rel: 'noopener noreferrer' }
                          : {})}
                      >
                        {label}
                        {english ? ' (EN)' : ''}
                      </a>
                    </li>
                  );
                })}
              </ul>
              {links === groups[2][1] && (
                <>
                  <h4 className="pt-2 text-sm font-semibold">{t.contact}</h4>
                  <div className="flex gap-4">
                    <a
                      href={github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted-foreground hover:text-foreground transition-colors"
                      aria-label="GitHub"
                    >
                      <Github className="h-5 w-5" />
                    </a>
                    <a
                      href="mailto:hello@creepjs.org"
                      className="text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={t.mail}
                    >
                      <Mail className="h-5 w-5" />
                    </a>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
        <div className="mt-8 border-t pt-8 text-center">
          <p className="text-muted-foreground text-sm">
            &copy; {new Date().getFullYear()} CreepJS. {t.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
