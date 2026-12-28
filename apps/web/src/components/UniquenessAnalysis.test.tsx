import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MessagesProvider } from '@/lib/i18n';
import zhNetwork from '@/messages/zh/network.json';
import zhChecker from '@/messages/zh/checker.json';
import zhCards from '@/messages/zh/cards.json';
import ruNetwork from '@/messages/ru/network.json';
import ruChecker from '@/messages/ru/checker.json';
import ruCards from '@/messages/ru/cards.json';
import { UniquenessAnalysis } from './UniquenessAnalysis';

describe('UniquenessAnalysis', () => {
  it('shows only warming state below k=20', () => {
    const html = renderToStaticMarkup(
      <UniquenessAnalysis
        baseline={{
          totalSamples: 7,
          kAnonThreshold: 20,
          estimates: {},
        }}
      />
    );

    expect(html).toContain('Baseline warming up (7/20)');
    expect(html).toContain('API submissions');
    expect(html).not.toMatch(/\d+% rarity/);
    expect(html).not.toContain('Uniqueness Score');
  });

  it('explains the full denominator and names both shown and withheld traits', () => {
    const html = renderToStaticMarkup(
      <UniquenessAnalysis
        baseline={{
          totalSamples: 200,
          kAnonThreshold: 20,
          estimates: {
            canvas: {
              component: 'canvas',
              bucket: 'hash',
              sampleSize: 20,
              rarity: 0.1,
              suppressed: false,
            },
            fonts: {
              component: 'fonts',
              bucket: 'group',
              sampleSize: null,
              rarity: null,
              suppressed: true,
            },
          },
        }}
      />
    );

    expect(html).toContain('90% rarity');
    expect(html).toContain('20 matches in 200 API submissions');
    expect(html).toContain('repeat submissions');
    expect(html).toContain('missing a trait');
    expect(html).toContain('Canvas');
    expect(html).toContain('Withheld for Fonts');
    expect(html).not.toMatch(/\b0 matches/);
  });

  it('distinguishes a missing estimate from a withheld count', () => {
    const baseline = { totalSamples: 40, kAnonThreshold: 20, estimates: {} };
    const missing = renderToStaticMarkup(
      <UniquenessAnalysis baseline={baseline} />
    );
    expect(missing).toContain('No comparable traits were returned');
    expect(missing).not.toMatch(/withheld|suppressed|\d+%/i);

    const withheld = renderToStaticMarkup(
      <UniquenessAnalysis
        baseline={{
          ...baseline,
          estimates: {
            screen: {
              component: 'screen',
              bucket: 'group',
              sampleSize: null,
              rarity: null,
              suppressed: true,
            },
          },
        }}
      />
    );
    expect(withheld).toContain('Withheld for Screen');
    expect(withheld).toContain('fewer than 20 matches');
    expect(withheld).not.toMatch(/\d+%|\b0 matches/);
  });

  it.each([
    {
      locale: 'zh' as const,
      messages: { network: zhNetwork, checker: zhChecker, cards: zhCards },
    },
    {
      locale: 'ru' as const,
      messages: { network: ruNetwork, checker: ruChecker, cards: ruCards },
    },
  ])(
    'keeps valid, withheld and invalid traits distinct in $locale',
    ({ locale, messages }) => {
      const html = renderToStaticMarkup(
        <MessagesProvider locale={locale} messages={messages}>
          <UniquenessAnalysis
            baseline={{
              totalSamples: 200,
              kAnonThreshold: 20,
              estimates: {
                screen: {
                  component: 'screen',
                  bucket: 'group',
                  sampleSize: 20,
                  rarity: 0.1,
                  suppressed: false,
                },
                fonts: {
                  component: 'fonts',
                  bucket: 'group',
                  sampleSize: null,
                  rarity: null,
                  suppressed: true,
                },
                timezone: {
                  component: 'timezone',
                  bucket: 'group',
                  sampleSize: 20,
                  rarity: 0.2,
                  suppressed: false,
                },
              },
            }}
          />
        </MessagesProvider>
      );
      expect(html).toMatch(/90\s*%/);
      expect(html).toContain(messages.checker.guide.sample);
      expect(html).toContain(messages.cards.collectors.screen);
      expect(html).toContain(messages.cards.collectors.fonts);
      expect(html).toContain(messages.network.sample.invalid);
      expect(html).not.toMatch(/80\s*%|Withheld|Fonts|Screen/);
    }
  );
});
