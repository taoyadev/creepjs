import { interpolate } from '@/lib/messages';
import en from '@/messages/en/cards.json';
import type { FingerprintResult } from '@creepjs/core';
import { fetchJson } from '@/lib/api-client';

export type BaselineComponent =
  | 'canvas'
  | 'webgl'
  | 'timezone'
  | 'fonts'
  | 'screen';

export interface BaselineEstimate {
  component: BaselineComponent;
  bucket: string;
  sampleSize: number | null;
  rarity: number | null;
  suppressed: boolean;
}

export interface BaselineResponse {
  totalSamples: number;
  kAnonThreshold: number;
  estimates: Partial<Record<BaselineComponent, BaselineEstimate>>;
}

export interface BaselineSummary {
  rarityScore: number | null;
  rarityPercent: number | null;
  sampleCount: number;
  availableComponents: number;
  estimates: Array<BaselineEstimate & { rarity: number; sampleSize: number }>;
  withheld: string[];
  invalid: boolean;
}

export interface BaselineProgress {
  sampleCount: number;
  threshold: number;
  warming: boolean;
}

function validSample(total: number, threshold: number) {
  return (
    Number.isSafeInteger(total) &&
    total >= 0 &&
    Number.isSafeInteger(threshold) &&
    threshold > 0
  );
}

export function getBaselineProgress(
  baseline: BaselineResponse | null | undefined
): BaselineProgress {
  const threshold = baseline?.kAnonThreshold ?? 20;
  const sampleCount = baseline?.totalSamples ?? 0;
  return {
    sampleCount,
    threshold,
    warming: Boolean(
      baseline &&
        validSample(baseline.totalSamples, baseline.kAnonThreshold) &&
        sampleCount < threshold
    ),
  };
}

export function buildBaselineQuery(result: FingerprintResult) {
  const params = new URLSearchParams();

  if (result.data.canvas?.hash) {
    params.set('canvas', result.data.canvas.hash);
  }

  const webglValue =
    result.data.webgl?.unmaskedRenderer || result.data.webgl?.renderer;
  if (webglValue) {
    params.set('webgl', webglValue);
  }

  if (result.data.timezone?.timezone) {
    params.set('timezone', result.data.timezone.timezone);
  }

  if (typeof result.data.fonts?.count === 'number') {
    params.set('fonts', String(result.data.fonts.count));
  }

  if (result.data.screen) {
    params.set(
      'screen',
      `${result.data.screen.width}x${result.data.screen.height}@${result.data.screen.devicePixelRatio.toFixed(1)}`
    );
  }

  return params.toString();
}

export async function fetchBaseline(
  result: FingerprintResult,
  signal?: AbortSignal
): Promise<BaselineResponse | null> {
  const query = buildBaselineQuery(result);
  if (!query) return null;

  const baseline = await fetchJson<BaselineResponse>(
    `/v1/stats/uniqueness?${query}`,
    {
      signal,
      timeoutMs: 8000,
    }
  );
  if (
    !baseline ||
    !validSample(baseline.totalSamples, baseline.kAnonThreshold) ||
    !baseline.estimates ||
    typeof baseline.estimates !== 'object' ||
    Array.isArray(baseline.estimates)
  )
    return null;
  return baseline;
}

const labels: Record<BaselineComponent, string> = {
  canvas: 'Canvas',
  webgl: 'WebGL',
  timezone: 'Timezone',
  fonts: 'Fonts',
  screen: 'Screen',
};

export function labelForBaselineComponent(component: BaselineComponent) {
  return labels[component];
}

function hasEstimate(
  estimate: BaselineEstimate | undefined,
  total: number,
  threshold: number
): estimate is BaselineEstimate & { rarity: number; sampleSize: number } {
  return (
    estimate?.suppressed === false &&
    typeof estimate.bucket === 'string' &&
    estimate.bucket.trim().length > 0 &&
    typeof estimate.sampleSize === 'number' &&
    Number.isSafeInteger(estimate.sampleSize) &&
    estimate.sampleSize >= threshold &&
    estimate.sampleSize <= total &&
    // The v1 API returns the matching fraction rounded to four decimals.
    estimate.rarity === Number((estimate.sampleSize / total).toFixed(4))
  );
}

export function summarizeBaseline(
  baseline: BaselineResponse | null | undefined,
  names: Record<BaselineComponent, string> = labels
): BaselineSummary | null {
  if (!baseline || !validSample(baseline.totalSamples, baseline.kAnonThreshold))
    return null;
  const traits = (Object.keys(labels) as BaselineComponent[])
    .map((key) => getBaselineEstimate(baseline, key))
    .filter((trait) => trait !== null);
  const { warming } = getBaselineProgress(baseline);
  const estimates = warming
    ? []
    : traits.filter((trait) =>
        hasEstimate(trait, baseline.totalSamples, baseline.kAnonThreshold)
      );
  const withheld = traits
    .filter((trait) => trait.suppressed === true)
    .map((trait) => names[trait.component]);

  const rarityScore = estimates.length
    ? estimates.reduce((sum, estimate) => sum + (1 - estimate.rarity), 0) /
      estimates.length
    : null;

  return {
    rarityScore,
    rarityPercent: rarityScore === null ? null : Math.round(rarityScore * 100),
    sampleCount: baseline.totalSamples,
    availableComponents: estimates.length,
    estimates,
    withheld,
    // Exclude inconsistent groups without discarding valid siblings. No
    // individual estimates can be evaluated while the sample is warming.
    invalid:
      !warming &&
      Object.keys(baseline.estimates).length >
        estimates.length + withheld.length,
  };
}

export function getBaselineEstimate(
  baseline: BaselineResponse | null | undefined,
  component: BaselineComponent
) {
  const estimate = baseline?.estimates?.[component];
  return estimate?.component === component ? estimate : null;
}

export function formatBaselineInsight(
  estimate: BaselineEstimate | null | undefined,
  kAnonThreshold: number | undefined,
  totalSamples?: number,
  messages = en.insight,
  format = 'en'
) {
  if (!estimate) return null;
  const threshold = kAnonThreshold;
  if (
    totalSamples === undefined ||
    threshold === undefined ||
    !validSample(totalSamples, threshold)
  )
    return messages.unavailable;
  const counts = {
    total: totalSamples.toLocaleString(format),
    threshold: threshold.toLocaleString(format),
  };
  if (totalSamples < threshold) {
    return interpolate(messages.warming, counts);
  }
  if (estimate.suppressed === true) {
    return interpolate(messages.withheld, counts);
  }

  if (!hasEstimate(estimate, totalSamples, threshold))
    return messages.unavailable;
  const rarityPercent = Math.round((1 - estimate.rarity) * 100);
  return interpolate(messages.matches, {
    matches: estimate.sampleSize.toLocaleString(format),
    total: counts.total,
    rarity: (rarityPercent / 100).toLocaleString(format, { style: 'percent' }),
  });
}
