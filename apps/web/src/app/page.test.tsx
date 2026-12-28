import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import HomePage from './page';
import { HomePage as SharedHome } from '@/components/HomePage';
import { getMessages, routeMessages } from '@/lib/catalog';
import { MessagesProvider } from '@/lib/i18n';
import { localeCodesFor, localePath } from '@/lib/locales';

(globalThis as typeof globalThis & { React: typeof React }).React = React;

describe('/ prerendered HTML', () => {
  it('leads with the automatic fingerprint scan and discloses its STUN contact first', () => {
    const html = renderToStaticMarkup(<HomePage />);
    const disclosure = html.indexOf('Its WebRTC check contacts Google STUN');
    const scan = html.indexOf('id="home-scan-title"');
    const ip = html.indexOf('Your public IP');

    expect(html.match(/<h1(?:\s|>)/g)).toHaveLength(1);
    expect(html).toContain('Browser fingerprint check</h1>');
    expect(disclosure).toBeGreaterThan(-1);
    expect(disclosure).toBeLessThan(scan);
    expect(scan).toBeLessThan(ip);
    expect(html).toContain('href="/privacy#data"');
  });
  it.each(localeCodesFor(''))(
    'renders the same live controls and safe destinations in %s',
    (locale) => {
      const home = getMessages(locale, 'home');
      const html = renderToStaticMarkup(
        <MessagesProvider locale={locale} messages={routeMessages(locale, '')}>
          <SharedHome locale={locale} />
        </MessagesProvider>
      );
      const scan = html.indexOf('id="home-scan-title"');
      const stun = html.indexOf('STUN');
      expect(stun).toBeGreaterThan(-1);
      expect(stun).toBeLessThan(scan);
      expect(html).toContain('role="progressbar"');
      expect(html).toContain(home.scan.checking);
      expect(html).toContain(home.scan.inspect);
      for (const label of Object.values(home.rows))
        expect(html).toContain(label);
      expect(html.indexOf(home.ip.detect)).toBeGreaterThan(scan);
      expect(html).not.toContain(home.ip.loading);
      expect(html).not.toContain('id="home-fingerprint-id"');
      for (const section of [
        'checker',
        'ip',
        'fingerprint',
        'privacy',
      ] as const) {
        expect(html).toContain('href="' + localePath(locale, section) + '"');
      }
      expect(html).toContain('href="/index.md"');
      expect(html).toContain('href="/llms.txt"');
    }
  );
});
