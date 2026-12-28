import { describe, expect, it } from 'vitest';
import {
  localePath,
  localeRoute,
  languagesFor,
  sections,
  localeCodesFor,
} from './locales';
import { readFileSync } from 'node:fs';
import sitemap from '../app/sitemap';
import { SITE_CONFIG } from './metadata';

describe('localized documents', () => {
  it('provides self-canonical language groups for each enabled route', () => {
    const links = sitemap();
    for (const section of sections) {
      const expected = languagesFor(localePath('en', section), SITE_CONFIG.url);
      for (const locale of localeCodesFor(section)) {
        const path = localePath(locale, section);
        expect(localeRoute(path)).toEqual({ locale, section });
        expect(
          links.find(
            (entry) =>
              entry.url.replace(/\/$/, '') ===
              (SITE_CONFIG.url + path).replace(/\/$/, '')
          )?.alternates?.languages
        ).toEqual(expected);
      }
    }
    expect(localeRoute('/ru/docs')).toBeNull();
    expect(localeRoute('/zh/checker.txt')).toBeNull();
  });
  it('uses document links and keeps old Flight responses out of the offline cache', () => {
    const sw = readFileSync('public/sw.js', 'utf8');
    expect(sw).toContain("request.headers.get('RSC')");
    expect(sw).toContain("url.searchParams.has('_rsc')");
    for (const f of [
      'Header.tsx',
      'MobileNav.tsx',
      'Footer.tsx',
      'TrackedLink.tsx',
    ]) {
      const file = readFileSync('src/components/' + f, 'utf8');
      expect(file).not.toContain('next/link');
      expect(file).toMatch(/<a\s/);
    }
  });
});
