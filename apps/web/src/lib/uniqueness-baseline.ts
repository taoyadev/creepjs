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
}

export interface BaselineProgress {
  sampleCount: number;
  threshold: number;
  warming: boolean;
}

export function getBaselineProgress(
  baseline: BaselineResponse | null | undefined
): BaselineProgress {
  const threshold = baseline?.kAnonThreshold ?? 20;
  const sampleCount = baseline?.totalSamples ?? 0;
  return {
    sampleCount,
    threshold,
    warming: sampleCount < threshold,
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

  return fetchJson<BaselineResponse>(`/v1/stats/uniqueness?${query}`, {
    signal,
    timeoutMs: 8000,
  });
}

export function labelForBaselineComponent(component: BaselineComponent) {
  const labels: Record<BaselineComponent, string> = {
    canvas: 'Canvas',
    webgl: 'WebGL',
    timezone: 'Timezone',
    fonts: 'Fonts',
    screen: 'Screen',
  };

  return labels[component];
}

function hasEstimate(
  estimate: BaselineEstimate | undefined
): estimate is BaselineEstimate & { rarity: number; sampleSize: number } {
  return (
    estimate?.suppressed === false &&
    typeof estimate.rarity === 'number' &&
    estimate.rarity >= 0 &&
    estimate.rarity <= 1 &&
    typeof estimate.sampleSize === 'number' &&
    Number.isInteger(estimate.sampleSize) &&
    estimate.sampleSize > 0
  );
}

export function summarizeBaseline(
  baseline: BaselineResponse | null | undefined
): BaselineSummary | null {
  if (!baseline) return null;
  const traits = Object.values(baseline.estimates ?? {});
  const estimates = getBaselineProgress(baseline).warming
    ? []
    : traits.filter(hasEstimate);
  const withheld = traits
    .filter((trait) => trait?.suppressed)
    .map((trait) => labelForBaselineComponent(trait.component));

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
  };
}

export function getBaselineEstimate(
  baseline: BaselineResponse | null | undefined,
  component: BaselineComponent
) {
  return baseline?.estimates?.[component] ?? null;
}

export function formatBaselineInsight(
  estimate: BaselineEstimate | null | undefined,
  kAnonThreshold: number | undefined,
  totalSamples?: number
) {
  if (!estimate) return null;
  const threshold = kAnonThreshold ?? 20;
  if (totalSamples === undefined) return 'No estimate available for this trait';
  if (totalSamples < threshold) {
    return `Baseline warming up (${totalSamples}/${threshold})`;
  }
  if (estimate.suppressed) {
    return `Population rarity hidden until at least ${threshold} matching samples exist`;
  }

  if (!hasEstimate(estimate)) return 'No estimate available for this trait';
  const rarityPercent = Math.round((1 - estimate.rarity) * 100);
  return `${estimate.sampleSize} matches in ${totalSamples} API submissions · ${rarityPercent}% rarity`;
}
