import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getMessages, routeMessages } from '@/lib/catalog';
import { MessagesProvider } from '@/lib/i18n';
import { localeCodesFor, localePath, registry } from '@/lib/locales';
import { interpolate } from '@/lib/messages';
import { CheckerPage } from '@/components/CheckerPage';
import { ScanProgress } from './ScanProgress';
import { SharedResultBanner } from './SharedResultBanner';

describe.each(localeCodesFor('checker'))('checker in %s', (locale) => {
  const t = getMessages(locale, 'checker');
  const shell = getMessages(locale, 'shell');
  const messages = { ...routeMessages(locale, 'checker'), shell };
  const { format } = registry[locale];

  it('explains the same collection, storage and comparison boundaries before interaction', () => {
    const html = renderToStaticMarkup(
      <MessagesProvider locale={locale} messages={messages}>
        <CheckerPage locale={locale} />
      </MessagesProvider>
    );
    expect(html.match(/<h1(?:\s|>)/g)).toHaveLength(1);
    expect(html).toContain(t.title);
    expect(html).toContain(t.disclosure);
    expect(html.indexOf(t.disclosure)).toBeLessThan(html.indexOf('id="scan"'));
    expect(html).toContain(t.historyNotice);
    expect(html).toContain(t.nav.name);
    expect(html).toContain(t.progress.bar);
    expect(html).toContain(shell.initializing);
    expect(html).toContain(t.guide.request);
    expect(html).toContain(t.guide.example);
    expect(html).toContain(t.guide.limits);
    expect(html).toContain(t.guide.recovery);
    expect(html).toContain('href="/checker.md"');
    expect(html).toContain(`href="${localePath(locale, 'privacy')}"`);
    expect(html).toContain(`href="${localePath(locale, 'fingerprint')}"`);
    // 57 default sources and the consistency check. The composite card is
    // not an additional collector and article counts are independent.
    expect(html).toContain(
      interpolate(t.inventory, {
        checks: (58).toLocaleString(format),
        categories: (8).toLocaleString(format),
      })
    );
  });

  it('keeps zero values, a diagnostic ID and scan failure distinct in a shared report', () => {
    const html = renderToStaticMarkup(
      <MessagesProvider locale={locale} messages={messages}>
        <SharedResultBanner
          snapshot={{
            fingerprintId: 'Example_0',
            coverage: 0,
            baselineCount: 0,
          }}
          failed
        />
        <ScanProgress
          status="error"
          progress={{ current: 0, total: 1, currentCollector: '' }}
          error={null}
          onRetry={() => undefined}
        />
      </MessagesProvider>
    );
    expect(html).toContain('Example_0');
    expect(html).toContain(t.snapshot.error);
    expect(html).not.toContain(t.snapshot.pending);
    expect(html).toContain(t.snapshot.coverage);
    expect(html).toContain(t.snapshot.baseline);
    expect(html).toContain(
      (0).toLocaleString(format, { style: 'percent', minimumFractionDigits: 1 })
    );
    expect(html).toContain(t.progress.error);
    expect(html).toContain(t.progress.retry);
  });
});
