'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { CollectorSummary, FingerprintResult } from '@creepjs/core';
import {
  collectorManifest,
  type CollectorManifestEntry,
} from '@creepjs/core/manifest';
import { useLocale, useMessages } from '@/lib/i18n';
import { interpolate } from '@/lib/messages';
import en from '@/messages/en/cards.json';
import network from '@/messages/en/network.json';
import {
  getBaselineProgress,
  type BaselineResponse,
  summarizeBaseline,
} from '@/lib/uniqueness-baseline';

interface ConfidenceDashboardProps {
  result: FingerprintResult;
  baseline: BaselineResponse | null;
}

type Category = CollectorManifestEntry['category'];
const categoryColors: Record<Category, string> = {
  graphics: 'hsl(var(--chart-1))',
  hardware: 'hsl(var(--chart-2))',
  browser: 'hsl(var(--chart-3))',
  system: 'hsl(var(--chart-4))',
  audio: 'hsl(var(--chart-5))',
  accessibility: 'hsl(var(--primary))',
  privacy: 'hsl(var(--chart-6, 210 90% 60%))',
  network: 'hsl(var(--warning))',
};

const ensureCoverageStats = (
  result: FingerprintResult,
  collectorEntries: Array<[string, CollectorSummary]>
) => {
  if (result.coverage) {
    return result.coverage;
  }

  if (collectorEntries.length === 0) {
    return { ratio: result.confidence, successful: 0, failed: 0, skipped: 0 };
  }

  const successful = collectorEntries.filter(
    ([, summary]) => summary.status === 'success'
  ).length;
  const failed = collectorEntries.filter(
    ([, summary]) => summary.status === 'error'
  ).length;
  const skipped = collectorEntries.filter(
    ([, summary]) => summary.status === 'skipped'
  ).length;
  const considered = successful + failed;
  return {
    ratio: considered === 0 ? result.confidence : successful / considered,
    successful,
    failed,
    skipped,
  };
};

const resolveCollectorStatus = (
  key: string,
  summaries: Record<string, CollectorSummary> | undefined,
  fingerprintData: Record<string, unknown>
): CollectorSummary['status'] => {
  const summary = summaries?.[key];
  if (summary) {
    return summary.status;
  }
  return fingerprintData[key] !== undefined && fingerprintData[key] !== null
    ? 'success'
    : 'skipped';
};

export function ConfidenceDashboard({
  result,
  baseline,
}: ConfidenceDashboardProps) {
  const t = useMessages('cards', en);
  const { format } = useLocale();
  const sample = useMessages('network', network).sample;
  const d = t.dashboard;
  const duration = (value: number, digits = 0) =>
    interpolate(t.fields.milliseconds, {
      value: value.toLocaleString(format, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
        useGrouping: false,
      }),
    });
  const percent = (value: number) =>
    (value / 100).toLocaleString(format, { style: 'percent' });
  const names: Readonly<Record<string, string>> = t.collectors;
  const label = (key: string) => names[key] ?? key;
  const { collectors: collectorSummaries, timings, data } = result;
  const collectorEntries = Object.entries(collectorSummaries || {});
  const coverage = ensureCoverageStats(result, collectorEntries);
  const coveragePercent = Math.round(coverage.ratio * 100);
  const totalTime =
    typeof timings.total === 'number'
      ? timings.total
      : Object.values(timings).reduce(
          (sum, duration = 0) => (sum || 0) + (duration ?? 0),
          0
        );
  const attemptedCollectors = coverage.successful + coverage.failed;
  const avgPerCollector =
    attemptedCollectors > 0
      ? collectorEntries.reduce(
          (sum, [, component]) =>
            sum + (component.status === 'skipped' ? 0 : component.duration),
          0
        ) / attemptedCollectors
      : 0;
  const totalCollectors =
    coverage.successful + coverage.failed + coverage.skipped;

  const dataRecord = data as Record<string, unknown>;
  // A display group can combine multiple readings. Count each recorded
  // measurement once under its manifest category.
  const categoryStats = (Object.keys(categoryColors) as Category[]).map(
    (category) => {
      const collectorKeys = collectorManifest
        .filter(
          ({ key, category: group }) =>
            group === category && key in (collectorSummaries ?? dataRecord)
        )
        .map(({ key }) => key);
      let successful = 0;
      let failed = 0;
      let skipped = 0;

      collectorKeys.forEach((collectorKey) => {
        const status = resolveCollectorStatus(
          collectorKey,
          collectorSummaries,
          dataRecord
        );
        if (status === 'success') {
          successful += 1;
        } else if (status === 'error') {
          failed += 1;
        } else {
          skipped += 1;
        }
      });

      return {
        key: category,
        name: t.categories[category],
        color: categoryColors[category],
        collectors: collectorKeys,
        successful,
        failed,
        skipped,
      };
    }
  );

  const topSlowCollectors = collectorEntries
    .filter(([, component]) => typeof component.duration === 'number')
    .sort(([, a], [, b]) => (b.duration ?? 0) - (a.duration ?? 0))
    .slice(0, 5)
    .map(([name, component]) => ({
      key: name,
      name: label(name),
      time: duration(component.duration, 2),
      status: component.status,
    }));

  const failingCollectors = collectorEntries.filter(
    ([, component]) => component.status === 'error'
  );
  const skippedCollectors = collectorEntries.filter(
    ([, component]) => component.status === 'skipped'
  );
  const baselineSummary = summarizeBaseline(baseline, t.collectors);
  const baselineProgress = getBaselineProgress(baseline);

  return (
    <div className="space-y-6 [overflow-wrap:anywhere]">
      <Card>
        <CardHeader>
          <CardTitle>{d.title}</CardTitle>
          <CardDescription>{d.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-6 md:flex-row md:items-center">
            <div className="flex w-full justify-center md:w-auto">
              <div className="relative h-48 w-48">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 192 192"
                  className="h-full w-full"
                >
                  <circle
                    cx="96"
                    cy="96"
                    r="88"
                    fill="none"
                    stroke="hsl(var(--muted))"
                    strokeWidth="12"
                    className="opacity-20"
                  />
                  <circle
                    cx="96"
                    cy="96"
                    r="88"
                    fill="none"
                    stroke={
                      coveragePercent >= 90
                        ? 'hsl(var(--success))'
                        : coveragePercent >= 70
                          ? 'hsl(var(--warning))'
                          : 'hsl(var(--destructive))'
                    }
                    strokeWidth="12"
                    strokeDasharray={`${(coveragePercent / 100) * 552.92} 552.92`}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                    style={{
                      filter: 'drop-shadow(0 0 8px currentColor)',
                    }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className="text-5xl font-bold">
                    {percent(coveragePercent)}
                  </div>
                  <div className="text-muted-foreground mt-1 text-sm">
                    {d.coverage}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid w-full min-w-0 flex-1 grid-cols-2 gap-4">
              <div className="bg-muted/50 space-y-1 rounded-lg p-4">
                <div className="text-primary text-2xl font-bold">
                  {coverage.successful}
                </div>
                <div className="text-muted-foreground text-sm">
                  {d.successful}
                </div>
              </div>
              <div className="bg-muted/50 space-y-1 rounded-lg p-4">
                <div className="text-primary text-2xl font-bold">
                  {coverage.failed}
                </div>
                <div className="text-muted-foreground text-sm">{d.failed}</div>
              </div>
              <div className="bg-muted/50 space-y-1 rounded-lg p-4">
                <div className="text-primary text-2xl font-bold">
                  {coverage.skipped}
                </div>
                <div className="text-muted-foreground text-sm">{d.skipped}</div>
              </div>
              <div className="bg-muted/50 space-y-1 rounded-lg p-4">
                <div className="text-primary text-2xl font-bold">
                  {totalCollectors}
                </div>
                <div className="text-muted-foreground text-sm">{d.total}</div>
              </div>
              <div className="bg-muted/50 space-y-1 rounded-lg p-4">
                <div className="text-primary text-2xl font-bold">
                  {duration(totalTime || 0)}
                </div>
                <div className="text-muted-foreground text-sm">{d.time}</div>
              </div>
              <div className="bg-muted/50 space-y-1 rounded-lg p-4">
                <div className="text-primary text-2xl font-bold">
                  {duration(avgPerCollector)}
                </div>
                <div className="text-muted-foreground text-sm">{d.average}</div>
              </div>
              {baselineSummary && (
                <div className="bg-muted/50 col-span-2 space-y-1 rounded-lg p-4">
                  <div className="text-primary text-2xl font-bold">
                    {baselineProgress.warming
                      ? `${baselineProgress.sampleCount.toLocaleString(format)}/${baselineProgress.threshold.toLocaleString(format)}`
                      : baselineSummary.rarityPercent !== null
                        ? percent(baselineSummary.rarityPercent)
                        : '—'}
                  </div>
                  <div className="text-muted-foreground text-sm">
                    {baselineProgress.warming ? d.warming : d.rarity}
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {baselineProgress.warming
                      ? interpolate(d.threshold, {
                          threshold:
                            baselineProgress.threshold.toLocaleString(format),
                        })
                      : baselineSummary.availableComponents
                        ? interpolate(d.comparable, {
                            traits:
                              baselineSummary.availableComponents.toLocaleString(
                                format
                              ),
                            total:
                              baselineSummary.sampleCount.toLocaleString(
                                format
                              ),
                          })
                        : baselineSummary.withheld.length
                          ? d.withheld
                          : baselineSummary.invalid
                            ? null
                            : d.missing}
                    {baselineSummary.invalid && <p>{sample.invalid}</p>}
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{d.categories}</CardTitle>
            <CardDescription>{d.categoryDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {categoryStats.map((category) => {
                const total = category.collectors.length;
                const percent =
                  total === 0 ? 0 : (category.successful / total) * 100;
                return (
                  <div key={category.key} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{category.name}</span>
                      <span className="text-muted-foreground">
                        {category.successful}/{total}
                      </span>
                    </div>
                    <div className="bg-muted h-2.5 w-full overflow-hidden rounded-full">
                      <div
                        className="h-full rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: category.color,
                        }}
                      />
                    </div>
                    <div className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs">
                      <span>
                        {d.ok}: {category.successful}
                      </span>
                      <span>
                        {d.failed}: {category.failed}
                      </span>
                      <span>
                        {d.skipped}: {category.skipped}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{d.insights}</CardTitle>
            <CardDescription>{d.insightsDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <div className="mb-2 text-sm font-semibold">{d.slowest}</div>
                <div className="space-y-2">
                  {topSlowCollectors.length === 0 && (
                    <div className="text-muted-foreground text-sm">
                      {d.noTiming}
                    </div>
                  )}
                  {topSlowCollectors.map((collector) => (
                    <div
                      key={collector.key}
                      className="flex flex-wrap items-center justify-between gap-1 rounded-lg border p-2"
                    >
                      <div>
                        <div className="text-sm font-medium">
                          {collector.name}
                        </div>
                        <div className="text-muted-foreground text-xs">
                          {collector.time}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          collector.status === 'success'
                            ? 'text-green-700 dark:text-green-300'
                            : collector.status === 'error'
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-muted-foreground'
                        }`}
                      >
                        {collector.status === 'success'
                          ? d.ok
                          : collector.status === 'error'
                            ? d.error
                            : d.skipped}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-2 text-sm font-semibold">{d.failures}</div>
                {failingCollectors.length === 0 ? (
                  <div className="text-muted-foreground text-sm">
                    {d.noFailures}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {failingCollectors.map(([name, component]) => (
                      <div key={name} className="rounded-lg border p-2">
                        <div className="text-sm font-medium">{label(name)}</div>
                        <div className="text-muted-foreground text-xs">
                          {component.error || d.unknown}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <div className="mb-2 text-sm font-semibold">
                  {d.skippedApis}
                </div>
                {skippedCollectors.length === 0 ? (
                  <div className="text-muted-foreground text-sm">
                    {d.noneSkipped}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {skippedCollectors.map(([name]) => (
                      <div key={name} className="rounded-lg border p-2">
                        <div className="text-sm font-medium">{label(name)}</div>
                        <div className="text-muted-foreground text-xs">
                          {d.disabled}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
