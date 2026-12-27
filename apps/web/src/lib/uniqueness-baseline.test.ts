import { describe, expect, it } from 'vitest';
import {
  formatBaselineInsight,
  getBaselineProgress,
  summarizeBaseline,
  type BaselineResponse,
} from './uniqueness-baseline';

function baseline(totalSamples: number): BaselineResponse {
  return {
    totalSamples,
    kAnonThreshold: 20,
    estimates: {
      canvas: {
        component: 'canvas',
        bucket: 'hash',
        sampleSize: 20,
        rarity: 0.05,
        suppressed: false,
      },
    },
  };
}

describe('uniqueness baseline honesty', () => {
  it.each([
    [400, 20, 19, 0.0475],
    [400, 20, 401, 1],
    [400, 20, 20, 0.25],
    [400, 0, 20, 0.05],
    [400, 19.5, 20, 0.05],
    [400.5, 20, 20, 0.05],
    [Number.NaN, 20, 20, 0.05],
  ])(
    'rejects inconsistent evidence (%s total, %s required, %s matches, %s share)',
    (total, k, matches, share) => {
      const value = baseline(total);
      value.kAnonThreshold = k;
      const trait = {
        ...value.estimates.canvas!,
        sampleSize: matches,
        rarity: share,
      };
      value.estimates.canvas = trait;
      expect(summarizeBaseline(value)?.rarityPercent ?? null).toBeNull();
      expect(formatBaselineInsight(trait, k, total)).toBe(
        'No estimate available for this trait'
      );
    }
  );

  it('uses the four-decimal API share and accepts only consistent disclosed traits', () => {
    const ready = baseline(60);
    ready.estimates.canvas!.rarity = 0.3333;
    ready.estimates.webgl = {
      ...ready.estimates.canvas!,
      component: 'webgl',
      sampleSize: 1,
      rarity: 0.0167,
    };
    expect(summarizeBaseline(ready)).toMatchObject({
      availableComponents: 1,
      rarityPercent: 67,
    });
    expect(formatBaselineInsight(ready.estimates.canvas, undefined, 60)).toBe(
      'No estimate available for this trait'
    );
  });
  it('does not infer a rate from an absent share or count', () => {
    const ready = baseline(400);
    const valid = { ...ready.estimates.canvas!, sampleSize: 20 };
    for (const estimate of [
      { ...valid, rarity: null },
      { ...valid, sampleSize: null },
      { ...valid, rarity: Number.NaN },
    ]) {
      ready.estimates.canvas = estimate;
      expect(formatBaselineInsight(estimate, 20, 400)).toBe(
        'No estimate available for this trait'
      );
      expect(summarizeBaseline(ready)?.rarityPercent).toBeNull();
    }
    expect(formatBaselineInsight(undefined, 20, 400)).toBeNull();
  });

  it('suppresses every rarity score while the baseline is warming', () => {
    expect(getBaselineProgress(baseline(19))).toEqual({
      sampleCount: 19,
      threshold: 20,
      warming: true,
    });
    expect(summarizeBaseline(baseline(19))).toMatchObject({
      rarityPercent: null,
      availableComponents: 0,
    });
    expect(formatBaselineInsight(baseline(19).estimates.canvas, 20, 19)).toBe(
      'Baseline warming up (19/20)'
    );
  });

  it('reveals a baseline-backed estimate only after the threshold', () => {
    expect(summarizeBaseline(baseline(400))).toMatchObject({
      rarityPercent: 95,
      availableComponents: 1,
    });
    expect(formatBaselineInsight(baseline(400).estimates.canvas, 20, 400)).toBe(
      '20 matches in 400 API submissions · 95% rarity'
    );
  });

  it('keeps a low-count bucket suppressed after the global baseline is ready', () => {
    const ready = baseline(20);
    const estimate = { ...ready.estimates.canvas!, suppressed: true };
    expect(formatBaselineInsight(estimate, 20, 20)).toBe(
      'Population rarity hidden until at least 20 matching samples exist'
    );
  });
});
