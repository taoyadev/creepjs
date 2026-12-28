import React from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import type { FingerprintResult } from '@creepjs/core';
import { collectorManifest, collectorTabs } from '@creepjs/core/manifest';
import { MessagesProvider } from '@/lib/i18n';
import { registry } from '@/lib/locales';
import en from '@/messages/en/cards.json';
import zh from '@/messages/zh/cards.json';
import ru from '@/messages/ru/cards.json';
import { describe, expect, it } from 'vitest';
import { renderCollectorCard, tabCollectors } from './renderCollectorCard';

(globalThis as typeof globalThis & { React: typeof React }).React = React;

describe('checker collector cards', () => {
  it('lists every category-tab collector, and only those, under All', () => {
    const keys = (tab: keyof typeof tabCollectors) =>
      tabCollectors[tab].map(({ key }) => key);
    const categoryKeys = (
      [
        'graphics',
        'system',
        'media',
        'network',
        'security',
        'accessibility',
      ] as const
    ).flatMap(keys);

    expect([...keys('all')].sort()).toEqual([...categoryKeys].sort());
    expect(keys('security')).toContain('domBlockers');
  });

  it('shows the population baseline on the cards that have one', () => {
    const fingerprint = {
      data: { canvas: { hash: 'c1' } },
      timings: {},
    } as unknown as FingerprintResult;
    const html = renderToStaticMarkup(
      <>
        {renderCollectorCard.graphics('canvas', fingerprint, {
          totalSamples: 3,
          kAnonThreshold: 20,
          estimates: {
            canvas: {
              component: 'canvas',
              bucket: 'c1',
              sampleSize: 1,
              rarity: 0.5,
            },
          },
        } as Parameters<typeof renderCollectorCard.graphics>[2])}
      </>
    );

    expect(html).toContain('Baseline warming up (3/20)');
  });

  it('leaves CheckerApp without its own copy of the cards', () => {
    const source = readFileSync(
      path.join(process.cwd(), 'src/components/checker/CheckerApp.tsx'),
      'utf8'
    );

    expect(source).not.toContain('<FingerprintCollectorCard');
  });

  it.each([
    ['en', en, '2 voices'],
    ['zh', zh, '2 种音色'],
    ['ru', ru, '2 голоса'],
  ] as const)(
    'localizes all tabs and manifest labels in %s',
    (locale, cards, voiceCount) => {
      expect(Object.keys(cards.collectors).sort()).toEqual(
        collectorManifest.map((entry) => entry.key).sort()
      );
      expect(Object.keys(cards.tabs).sort()).toEqual(
        collectorTabs.map((entry) => entry.key).sort()
      );
      const fingerprint: FingerprintResult = {
        fingerprintId: 'example',
        timestamp: 1,
        confidence: 1,
        timings: { total: 3 },
        collectors: {},
        data: {
          canvas: { hash: 'diagnostic-code' },
          monochrome: 0,
          forcedColors: { active: false },
          voices: { count: 2, voices: [] },
        },
        coverage: { ratio: 1, successful: 4, failed: 0, skipped: 0 },
      };
      const html = renderToStaticMarkup(
        <MessagesProvider locale={locale} messages={{ cards }}>
          {tabCollectors.all.map(({ key, tab }) =>
            renderCollectorCard[tab](
              key,
              fingerprint,
              {
                totalSamples: 200,
                kAnonThreshold: 20,
                estimates: {
                  canvas: {
                    component: 'canvas',
                    bucket: 'diagnostic-code',
                    sampleSize: 20,
                    rarity: 0.1,
                    suppressed: false,
                  },
                },
              },
              cards,
              registry[locale].format
            )
          )}
        </MessagesProvider>
      );
      expect(html).toContain('diagnostic-code');
      expect(html).toMatch(/90\s*%/);
      expect(html).toContain(cards.fields.monoDepth);
      expect(html).toContain('>0</span>');
      expect(html).toContain(cards.fields.disabled);
      expect(html).toContain(
        'aria-label="' +
          cards.fields.about.replace('{title}', cards.fields.canvas) +
          '"'
      );
      expect(html).toContain(voiceCount);
    }
  );
});
