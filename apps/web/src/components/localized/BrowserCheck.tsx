'use client';

import { useState } from 'react';
import type { FingerprintData } from '@creepjs/core';
import { useFingerprintScan } from '@/components/checker/hooks/useFingerprintScan';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  getBaselineEstimate,
  getBaselineProgress,
  summarizeBaseline,
  type BaselineResponse,
} from '@/lib/uniqueness-baseline';
import { browserCheckCopy } from './BrowserCheckCopy';

type Locale = keyof typeof browserCheckCopy;
const comparisonKeys = [
  'canvas',
  'webgl',
  'timezone',
  'fonts',
  'screen',
] as const;

function readings(data: FingerprintData) {
  const screen = data.screen;
  return {
    screen: screen
      ? `${screen.width} × ${screen.height} @ ${screen.devicePixelRatio}×`
      : undefined,
    timezone: data.timezone?.timezone,
    language: data.navigator?.language,
    threads: data.hardwareConcurrency,
    fonts: data.fonts?.count,
    webgl: data.webgl?.unmaskedRenderer || data.webgl?.renderer,
    touch: data.touchSupport?.maxTouchPoints,
    cookies: data.cookiesEnabled,
  };
}

type Readings = ReturnType<typeof readings>;

function SampleResult({
  locale,
  baseline,
}: {
  locale: Locale;
  baseline: BaselineResponse | null;
}) {
  const copy = browserCheckCopy[locale];
  const summary = summarizeBaseline(baseline);
  const { threshold, sampleCount, warming } = getBaselineProgress(baseline);
  if (!summary) return <p role="status">{copy.unavailable}</p>;
  if (warming) {
    return (
      <p role="status">
        {copy.warming} ({sampleCount}/{threshold})
      </p>
    );
  }
  const hidden = comparisonKeys.filter(
    (key) => getBaselineEstimate(baseline, key)?.suppressed === true
  );
  if (!summary.estimates.length && !hidden.length) {
    return <p role="status">{copy.empty}</p>;
  }
  return (
    <div aria-live="polite" className="space-y-3">
      <p className="text-muted-foreground">{copy.sample}</p>
      {summary.estimates.length > 0 && (
        <dl className="grid gap-2 sm:grid-cols-2">
          {summary.estimates.map(({ component, sampleSize, rarity }) => (
            <div key={component} className="bg-muted/60 rounded-lg p-3">
              <dt className="font-semibold">{copy.labels[component]}</dt>
              <dd>
                {copy.matches} · {sampleSize} / {sampleCount}
              </dd>
              <dd>
                {copy.rarity} · {Math.round((1 - rarity) * 100)}%
              </dd>
            </div>
          ))}
        </dl>
      )}
      {hidden.length > 0 && (
        <p>
          <strong>
            {hidden
              .map((key) => copy.labels[key])
              .join(locale === 'zh' ? '、' : ', ')}
          </strong>{' '}
          · {copy.withheld(threshold)}
        </p>
      )}
    </div>
  );
}

export function BrowserCheck({
  locale,
  compact = false,
}: {
  locale: Locale;
  compact?: boolean;
}) {
  const copy = browserCheckCopy[locale];
  const {
    fingerprint,
    progress,
    status,
    scan,
    baseline,
    baselineStatus,
    compareBaseline,
  } = useFingerprintScan({ reportRun: false });
  // Keep just the visible values from the previous run, never the full report.
  const [previous, setPrevious] = useState<Readings | null>(null);
  const current = fingerprint && readings(fingerprint.data);
  const fields = current ? (Object.keys(current) as Array<keyof Readings>) : [];
  const loading = status === 'loading';
  const comparing = previous && current && status === 'ready';
  const changed = fields.filter(
    (key) => comparing && previous?.[key] !== current?.[key]
  );
  const comparable = fields.some(
    (key) => previous?.[key] != null && current?.[key] != null
  );
  const format = (value: Readings[keyof Readings]) => {
    if (value == null || value === '') return copy.missing;
    if (typeof value === 'boolean') return value ? copy.enabled : copy.disabled;
    return value;
  };

  function repeat() {
    if (!compact && current) setPrevious(current);
    void scan();
  }

  return (
    <div className="live-only space-y-5">
      <section className="bg-card text-card-foreground min-w-0 space-y-4 rounded-xl border p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{copy.id}</h2>
          {!loading && (
            <Button
              type="button"
              variant="outline"
              className="max-w-full whitespace-normal"
              onClick={repeat}
            >
              {status === 'error'
                ? copy.retry
                : compact
                  ? copy.rerun
                  : copy.rerunCompare}
            </Button>
          )}
        </div>
        {loading && (
          <div className="space-y-2">
            <p role="status" className="text-sm">
              {copy.scanning}
            </p>
            {progress.total > 1 && (
              <Progress
                label={copy.scanning}
                value={progress.current}
                max={progress.total}
              />
            )}
          </div>
        )}
        {status === 'error' && (
          <p role="alert" className="text-destructive text-sm">
            {copy.error} {fingerprint && copy.retained}
          </p>
        )}
        {fingerprint && current && (
          <>
            <code
              dir="ltr"
              className="bg-muted block break-all rounded-lg p-3 font-mono text-base font-semibold sm:text-lg"
            >
              {fingerprint.fingerprintId}
            </code>
            <div className="space-y-1 text-sm leading-6">
              <p role="status" className="font-medium">
                {copy.coverage} ·{' '}
                {(fingerprint.coverage.ratio * 100).toFixed(1)}%
              </p>
              <p className="text-muted-foreground">
                {copy.returned} {fingerprint.coverage.successful} ·{' '}
                {copy.failed} {fingerprint.coverage.failed} · {copy.skipped}{' '}
                {fingerprint.coverage.skipped}
              </p>
              <p className="text-muted-foreground">{copy.meaning}</p>
            </div>
            {!compact && <p className="text-sm leading-6">{copy.hint}</p>}
            {comparing && (
              <p role="status" className="text-primary text-sm font-semibold">
                {changed.length
                  ? `${copy.changed} · ${changed.length}`
                  : comparable
                    ? copy.unchanged
                    : copy.nothing}
              </p>
            )}
            <dl className="grid gap-2 sm:grid-cols-2">
              {fields.map((key) => (
                <div
                  key={key}
                  className="bg-muted/50 min-w-0 rounded-lg p-3 text-sm"
                >
                  <dt className="text-muted-foreground">{copy.labels[key]}</dt>
                  <dd className="mt-1 font-medium [overflow-wrap:anywhere]">
                    {format(current[key])}
                  </dd>
                  {changed.includes(key) && previous && (
                    <dd className="text-primary mt-1 [overflow-wrap:anywhere]">
                      {copy.before} · {format(previous[key])}
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          </>
        )}
      </section>
      {compact ? (
        <a
          className="text-primary inline-block font-medium underline underline-offset-4"
          href={`/${locale}/checker`}
        >
          {copy.open}
        </a>
      ) : (
        <section className="bg-card text-card-foreground space-y-3 rounded-xl border p-4 text-sm leading-6 sm:p-6">
          <h2 className="text-lg font-semibold">{copy.optional}</h2>
          <p className="text-muted-foreground">{copy.disclosure}</p>
          {baselineStatus === 'ready' ? (
            <SampleResult locale={locale} baseline={baseline} />
          ) : (
            <>
              <Button
                type="button"
                className="max-w-full whitespace-normal"
                disabled={status !== 'ready' || baselineStatus === 'loading'}
                onClick={() => void compareBaseline()}
              >
                {baselineStatus === 'loading'
                  ? copy.loading
                  : baselineStatus === 'error'
                    ? copy.retryCompare
                    : copy.compare}
              </Button>
              {baselineStatus === 'error' && (
                <p role="alert">{copy.unavailable}</p>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
