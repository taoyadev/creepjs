import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getMessages, routeMessages } from '@/lib/catalog';
import { MessagesProvider } from '@/lib/i18n';
import { localeCodesFor, localePath } from '@/lib/locales';
import { absoluteUrl, FINGERPRINT_TECHNIQUES } from '@/lib/seo-routes';
import { SignalIndexPage } from './SignalIndexPage';

describe('signal index before hydration', () => {
  it.each(localeCodesFor('fingerprint'))(
    'renders every signal, translated controls and canonical destinations in %s',
    (locale) => {
      const t = getMessages(locale, 'signals');
      const html = renderToStaticMarkup(
        <MessagesProvider
          locale={locale}
          messages={routeMessages(locale, 'fingerprint')}
        >
          <SignalIndexPage locale={locale} />
        </MessagesProvider>
      );
      expect(html.match(/<h1\b/g)).toHaveLength(1);
      expect(html).toContain(`>${t.title}</h1>`);
      expect(html).toContain(absoluteUrl(localePath(locale, 'fingerprint')));
      expect(html).toContain(`>${t.search}</label>`);
      expect(html).toContain(`>${t.category}</label>`);
      expect(html).toContain('role="status"');
      const categories = new Set(FINGERPRINT_TECHNIQUES.map((s) => s.category));
      for (const key of categories) {
        expect(html).toContain(
          `<option value="${key}">${t.categories[key]}</option>`
        );
      }
      for (const label of Object.values(t.shortcuts))
        expect(html).toContain(`>${label}</button>`);
      const cards = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) ?? [];
      expect(cards).toHaveLength(FINGERPRINT_TECHNIQUES.length);
      for (const { slug, name } of FINGERPRINT_TECHNIQUES) {
        const card = cards.find((link) =>
          link.includes(`href="/fingerprint/${slug}"`)
        );
        expect(card).toMatch(/hreflang="en"/i);
        expect(card).toContain(t.items[slug].name);
        expect(card?.replaceAll('&#x27;', "'")).toContain(
          t.items[slug].description
        );
        if (locale !== 'en') {
          expect(card).toContain(name);
          expect(card).toContain(t.destination);
        }
      }
    }
  );
});
