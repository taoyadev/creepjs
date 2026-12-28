import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { FingerprintResult } from '@creepjs/core';
import { ConfidenceDashboard } from './ConfidenceDashboard';
import { MessagesProvider } from '@/lib/i18n';
import zh from '@/messages/zh/cards.json';
import ru from '@/messages/ru/cards.json';

describe('coverage interpretation', () => {
  it('averages actual collector durations and never invents an unrequested baseline count', () => {
    const result: FingerprintResult = {
      fingerprintId: 'example',
      data: {},
      timestamp: 1,
      confidence: 0.5,
      coverage: { ratio: 0.5, successful: 1, failed: 1, skipped: 0 },
      timings: { total: 25 },
      collectors: {
        canvas: { status: 'success', duration: 10 },
        webgl: { status: 'error', duration: 30 },
      },
    };
    const html = renderToStaticMarkup(
      <ConfidenceDashboard result={result} baseline={null} />
    );
    expect(html).toContain('>20ms</div>');
    expect(html).toContain('Avg per Attempted');
    expect(html).not.toContain('Baseline warming up');
    expect(html).not.toContain('0/20');
    const missing = renderToStaticMarkup(
      <ConfidenceDashboard
        result={result}
        baseline={{ totalSamples: 40, kAnonThreshold: 20, estimates: {} }}
      />
    );
    expect(missing).not.toContain('Blended from 0');
    expect(missing).toContain('No comparable traits were returned');
  });

  it.each([
    ['zh', zh],
    ['ru', ru],
  ] as const)(
    'uses only actual collector summaries for category totals in %s',
    (locale, cards) => {
      const result: FingerprintResult = {
        fingerprintId: 'example',
        timestamp: 1,
        confidence: 0.5,
        timings: { total: 30 },
        data: { monochrome: 0 },
        coverage: { ratio: 0.5, successful: 1, failed: 1, skipped: 1 },
        collectors: {
          monochrome: { status: 'success', duration: 10, value: 0 },
          screen: { status: 'error', duration: 20, error: 'NotAllowedError' },
          applePay: { status: 'skipped', duration: 0 },
        },
      };
      const html = renderToStaticMarkup(
        <MessagesProvider locale={locale} messages={{ cards }}>
          <ConfidenceDashboard result={result} baseline={null} />
        </MessagesProvider>
      );
      expect(html).toContain(cards.dashboard.title);
      expect(html).toContain(cards.dashboard.skipped);
      expect(html).toContain(cards.collectors.monochrome);
      expect(html).toContain('NotAllowedError');
      expect(html).toMatch(/>50\s*%<\/div>/);
      expect(html).toContain('>1/2</span>');
      expect(html).toContain('>0/1</span>');
      expect(html).toContain('>3</div>');
      expect(html).not.toContain('Skipped');
    }
  );
  it('separates a malformed estimate from an empty response', () => {
    const result: FingerprintResult = {
      fingerprintId: 'example',
      timestamp: 1,
      confidence: 0,
      timings: {},
      data: {},
      collectors: {},
      coverage: { ratio: 0, successful: 0, failed: 0, skipped: 0 },
    };
    const html = renderToStaticMarkup(
      <ConfidenceDashboard
        result={result}
        baseline={{
          totalSamples: 200,
          kAnonThreshold: 20,
          estimates: {
            canvas: {
              component: 'canvas',
              bucket: 'group',
              sampleSize: 20,
              rarity: 0.6,
              suppressed: false,
            },
          },
        }}
      />
    );
    expect(html).toContain('Some comparison data was inconsistent');
    expect(html).not.toContain('No comparable traits were returned');
    expect(html).not.toContain('40%');
  });
});
