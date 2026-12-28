import { readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';
import { getMessages, routeMessages, validateMessages } from './catalog';
import { localeCodes, localeCodesFor, registry, sections } from './locales';
import { plural, type Catalog } from './messages';
import { FINGERPRINT_TECHNIQUES, STATIC_SEO_ROUTES } from './seo-routes';
import inventory from '../../content-readiness.json';
import { languageDestination } from '@/components/LanguageMenu';

describe('locale contracts', () => {
  it('loads complete dictionaries for enabled tasks without sending unrelated pages', () => {
    const enabled = localeCodes.filter((locale) =>
      sections.some((section) => localeCodesFor(section).includes(locale))
    );
    expect(new Set(enabled.map((locale) => registry[locale].lang)).size).toBe(
      enabled.length
    );
    expect(
      new Set(enabled.map((locale) => registry[locale].segment)).size
    ).toBe(enabled.length);
    for (const code of enabled) {
      for (const file of readdirSync('src/messages/' + code)) {
        const namespace = file.replace(/\.json$/, '') as keyof Catalog;
        expect(getMessages(code, namespace)).toBeDefined();
      }
      expect(Object.keys(routeMessages(code, 'ip'))).toEqual(['ip']);
      expect(routeMessages(code, 'checker')).not.toHaveProperty('privacy');
      expect(getMessages(code, 'cards').collectors).toHaveProperty('canvas');
    }
  });
  it('rejects omissions, extra keys, whitespace and changed substitutions', () => {
    const schema = { action: 'Open {name}' };
    for (const invalid of [
      {},
      { ...schema, other: 'Extra' },
      { action: ' ' },
      { action: 'Open {file}' },
      { action: '{name} {name}' },
    ]) {
      expect(() => validateMessages(schema, invalid, 'test')).toThrow();
    }
    expect(() =>
      validateMessages(schema, { action: '{name} を開く' }, 'test')
    ).not.toThrow();
  });
  it('uses language plural rules including Russian teens', () => {
    const ru = getMessages('ru', 'signals').total;
    expect([1, 2, 5, 11, 21, 22].map((n) => plural(ru, n, 'ru-RU'))).toEqual([
      '1 признака',
      '2 признаков',
      '5 признаков',
      '11 признаков',
      '21 признака',
      '22 признаков',
    ]);
  });
  it('retains only recognized section context across languages', () => {
    const source = new URL(
      'https://example.org/checker?tab=media&fp=id&cov=10&b=3&q=value&token=private#history'
    );
    expect(languageDestination('ru', 'checker', source)).toBe(
      '/ru/checker?tab=media#history'
    );
    expect(languageDestination('en', 'ip', source)).toBe('/ip');
    source.hash = '#untrusted';
    source.searchParams.set('category', 'Graphics');
    expect(languageDestination('zh', 'fingerprint', source)).toBe(
      '/zh/fingerprint?category=Graphics'
    );
    source.searchParams.set('category', 'Arbitrary');
    expect(languageDestination('zh', 'fingerprint', source)).toBe(
      '/zh/fingerprint'
    );
  });
  it('tracks every English article and page outside the shared tasks', () => {
    expect(Object.keys(inventory.signals).sort()).toEqual(
      FINGERPRINT_TECHNIQUES.map((t) => '/fingerprint/' + t.slug).sort()
    );
    const shared = sections.map((s) => '/' + s);
    const other = STATIC_SEO_ROUTES.map((r) => r.path).filter(
      (path) => !shared.includes(path)
    );
    expect(Object.keys(inventory.pages).sort()).toEqual(
      [...new Set([...other, '/proxy-providers'])].sort()
    );
    for (const [path, item] of Object.entries(inventory.signals))
      expect(item.markdown).toBe(
        path.replace('/fingerprint/', '/content/fingerprints/') + '.md'
      );
  });
  it('keeps new English-only action and accessibility labels out of shared controls', () => {
    const sources = readdirSync('src/components', {
      recursive: true,
      encoding: 'utf8',
    }).filter(
      (path) =>
        !path.includes('.test.') &&
        /^(checker\/|home\/(HomeFingerprintScan|LiveIpCard)|ip\/|[^/]+Page\.|(MobileNav|Header|LanguageMenu|ThemeToggle|CopyButton|SignalLibrary|FingerprintHistory|FingerprintComparison|ExportReport|ConfidenceDashboard|UniquenessAnalysis)\.)/.test(
          path
        ) &&
        path.endsWith('.tsx')
    );
    const violations: string[] = [];
    for (const path of sources) {
      const src = ts.createSourceFile(
        path,
        readFileSync('src/components/' + path, 'utf8'),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );
      function check(node: ts.Node) {
        if (
          ts.isJsxAttribute(node) &&
          /^(aria-label|ariaLabel|title|successMessage|placeholder)$/.test(
            node.name.getText()
          ) &&
          node.initializer &&
          ts.isStringLiteral(node.initializer) &&
          /[A-Za-z]+ [a-z]/.test(node.initializer.text)
        )
          violations.push(path + ': ' + node.name.getText());
        if (
          ts.isJsxText(node) &&
          /[A-Za-z]{2,}/.test(node.text) &&
          ts.isJsxElement(node.parent) &&
          ['Button', 'button', 'label', 'summary', 'TabsTrigger'].includes(
            node.parent.openingElement.tagName.getText()
          )
        )
          violations.push(path + ': ' + node.text.trim());
        ts.forEachChild(node, check);
      }
      check(src);
    }
    expect(violations).toEqual([]);
  });
});
