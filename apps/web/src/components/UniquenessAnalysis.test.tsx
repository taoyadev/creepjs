import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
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
});
