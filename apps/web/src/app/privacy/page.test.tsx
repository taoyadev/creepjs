import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PrivacyPage } from '@/components/PrivacyPage';
import { getMessages } from '@/lib/catalog';
import { localeCodesFor, localePath } from '@/lib/locales';

(globalThis as typeof globalThis & { React: typeof React }).React = React;

describe('privacy policy', () => {
  it.each(localeCodesFor('privacy'))(
    'keeps the full policy and localized deletion instructions in %s',
    (locale) => {
      const html = renderToStaticMarkup(<PrivacyPage locale={locale} />);
      const t = getMessages(locale, 'privacy');
      const history = getMessages(locale, 'history');
      expect(html.match(/<h1(?:\s|>)/g)).toHaveLength(1);
      expect(html.match(/<h2(?:\s|>)/g)).toHaveLength(5);
      for (const id of [
        'purpose',
        'data',
        'analytics',
        'partnerships',
        'choices',
      ] as const) {
        expect(html).toContain('href="#' + id + '"');
        expect(html).toContain('id="' + id + '"');
        expect(html).toContain(t[id].title.replaceAll('&', '&amp;'));
      }
      for (const fact of [
        'localStorage',
        'stun.l.google.com',
        'SHA-256',
        'Cloudflare KV',
        'cf_clearance',
        '?q=',
        'GPC',
        'DNT',
        'no-referrer',
        history.enable,
        history.clear,
        getMessages(locale, 'checker').guideLabels.request,
      ]) {
        expect(html).toContain(fact);
      }
      expect(html).toContain(
        'href="' + localePath(locale, 'checker') + '#history"'
      );
      expect(html).not.toContain('{history}');
      if (locale !== 'en') {
        expect(html).toContain('href="/privacy"');
        expect(html).toContain(t.authoritative);
      }
    }
  );
});
