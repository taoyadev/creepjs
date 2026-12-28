import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { FingerprintResult } from '@creepjs/core';
import { MessagesProvider } from '@/lib/i18n';
import zh from '@/messages/zh/network.json';
import ru from '@/messages/ru/network.json';
import { NetworkTrustReport } from './NetworkTrustReport';

const result = {
  confidence: 0.9,
  coverage: { ratio: 0.9, successful: 45, failed: 1, skipped: 4 },
  data: {
    lies: { liesCount: 0 },
    navigator: { webdriver: false },
    resistance: {
      detections: {},
      totalDetections: 0,
      privacyToolDetected: false,
    },
  },
} as FingerprintResult;

describe('NetworkTrustReport', () => {
  it('keeps browser evidence visible when network context is blocked', () => {
    const html = renderToStaticMarkup(
      <NetworkTrustReport
        result={result}
        ownIp={{ status: 'error', data: null }}
        onRetryIp={() => undefined}
      />
    );

    expect(html).toContain('id="trust"');
    expect(html).toContain('Browser consistency');
    expect(html).toContain('Network context');
    expect(html).toContain('Retry network context');
    expect(html).not.toContain('Investigate this IP');
  });

  it.each([
    { locale: 'zh' as const, network: zh },
    { locale: 'ru' as const, network: ru },
  ])(
    'localizes the optional lookup and its destination in $locale',
    ({ locale, network }) => {
      function report(
        ownIp: React.ComponentProps<typeof NetworkTrustReport>['ownIp']
      ) {
        return renderToStaticMarkup(
          <MessagesProvider locale={locale} messages={{ network }}>
            <NetworkTrustReport
              result={result}
              ownIp={ownIp}
              onRetryIp={() => undefined}
            />
          </MessagesProvider>
        );
      }
      const idle = report({ status: 'idle', data: null });
      expect(idle).toContain(network.disclosure);
      expect(idle).toContain(network.idle);
      expect(idle).toContain(network.detect);
      expect(idle).not.toContain('/ip?q=');
      expect(report({ status: 'loading', data: null })).toContain(
        'disabled=""'
      );
      expect(report({ status: 'error', data: null })).toContain(network.retry);
      const ready = report({
        status: 'ready',
        data: {
          ip: '2001:db8::8',
          asn: { organization: 'Example', number: 64512 },
          risk: { highRisk: false, score: 0, band: 'low' },
        },
      });
      expect(ready).toContain(network.linkDisclosure);
      expect(ready).toContain(`href="/${locale}/ip?q=2001%3Adb8%3A%3A8"`);
      expect(ready).toContain('Example · AS64512');
      expect(ready).toContain('low');
      expect(ready).not.toContain(network.noBand);
      expect(ready).not.toContain('Network Trust Report');
    }
  );
});
