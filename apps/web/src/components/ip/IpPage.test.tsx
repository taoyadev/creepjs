import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getMessages, routeMessages } from '@/lib/catalog';
import { ApiError } from '@/lib/api-client';
import { MessagesProvider } from '@/lib/i18n';
import {
  batchFailureReason,
  parseIpBatchInput,
  validateIpBatchInput,
} from '@/lib/ip-batch';
import { assessIpResult } from '@/lib/ip-result';
import { localeCodesFor, localePath, registry } from '@/lib/locales';
import {
  publicIpLookupErrorMessage,
  type PublicIpLookupResult,
} from '@/lib/public-ip-lookup';
import { IpPage } from '../IpPage';
import { IpReport } from './IpReport';

const report: PublicIpLookupResult = {
  data: {
    ip: '192.0.2.1',
    score: { risk_score: 0, verdict: 'allow' },
    classification: { is_proxy: false, is_vpn: false },
    location: { latitude: 0, longitude: 0 },
    network: { asn: 'AS64512' },
  },
  cached: true,
  highRisk: false,
  rateLimit: { limit: 30, remaining: 0, reset: null, tier: 'public' },
};

describe.each(localeCodesFor('ip'))('IP lookup in %s', (locale) => {
  const ip = getMessages(locale, 'ip');
  const messages = {
    ...routeMessages(locale, 'ip'),
    shell: getMessages(locale, 'shell'),
  };

  it('offers the same single and batch controls with explicit own-IP disclosure on first render', () => {
    const html = renderToStaticMarkup(
      <MessagesProvider locale={locale} messages={messages}>
        <IpPage />
      </MessagesProvider>
    );
    for (const label of [
      ip.title,
      ip.detect,
      ip.ownNotice,
      ip.notice,
      ip.batchToggle,
      ip.batch.token,
      ip.batch.run,
      ip.scoringTitle,
    ]) {
      expect(html).toContain(renderToStaticMarkup(<>{label}</>));
    }
    expect(html).not.toContain(ip.detecting);
    expect(html).toContain('type="password"');
    expect(html).toContain('id="batch-ip-list"');
    expect(html.match(/<h1[ >]/gu)).toHaveLength(1);
  });

  it('keeps false and zero separate from missing evidence in the localized report', () => {
    const assessment = assessIpResult(report, ip);
    expect(assessment.state).toBe('partial');
    expect(assessment.missing).toEqual([
      ip.assessment.classification,
      ip.assessment.geo,
    ]);
    const html = renderToStaticMarkup(
      <MessagesProvider locale={locale} messages={messages}>
        <IpReport
          result={report}
          assessment={assessment}
          input={report.data.ip}
          checkedAt="10:00"
          shareUrl={localePath(locale, 'ip') + '?q=' + report.data.ip}
        />
      </MessagesProvider>
    );
    for (const text of [
      ip.risk,
      '0, 0',
      'AS64512',
      'allow',
      ip.notFlagged,
      ip.missing,
      ip.cached,
      ip.limits,
      ip.copyJson,
      ip.copyLink,
      ip.noReset,
    ]) {
      expect(html).toContain(renderToStaticMarkup(<>{text}</>));
    }
    expect(html).toContain('href="' + localePath(locale, 'privacy') + '"');
    expect(html).toMatch(/hreflang="en"/i);
  });

  it('translates batch validation, capacity and timeout without echoing upstream errors', () => {
    expect(
      validateIpBatchInput(parseIpBatchInput(''), false, ip.batch.validation)
    ).toEqual([ip.batch.validation.token, ip.batch.validation.address]);
    expect(batchFailureReason('capacity', ip.batch.reasons)).toBe(
      ip.batch.reasons.capacity
    );
    expect(batchFailureReason('constructor', ip.batch.reasons)).toBe(
      ip.batch.reasons['provider-unavailable']
    );
    expect(
      publicIpLookupErrorMessage(
        new ApiError('upstream', 408),
        ip.errors,
        registry[locale].format
      )
    ).toBe(ip.errors.timeout);
  });
});

it('uses Russian retry inflections without echoing addresses', () => {
  const ru = getMessages('ru', 'ip');
  for (const [seconds, text] of [
    [1, '1 секунду'],
    [3, '3 секунды'],
    [11, '11 секунд'],
    [21, '21 секунду'],
  ] as const) {
    const message = publicIpLookupErrorMessage(
      new ApiError(report.data.ip, 429, null, seconds),
      ru.errors,
      registry.ru.format
    );
    expect(message).toContain(text);
    expect(message).not.toContain(report.data.ip);
  }
});
