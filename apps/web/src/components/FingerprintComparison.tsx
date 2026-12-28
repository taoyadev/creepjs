'use client';

import React from 'react';
import { useLocale, useMessages } from '@/lib/i18n';
import { interpolate } from '@/lib/messages';
import en from '@/messages/en/history.json';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { FingerprintResult } from '@creepjs/core';
import {
  ArrowLeftRight,
  Calendar,
  Hash,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react';

interface FingerprintComparisonProps {
  fingerprint1: FingerprintResult;
  fingerprint2: FingerprintResult;
  onClose: () => void;
}

type Label = Exclude<keyof typeof en, 'exported'>;
type Reading = string | number | boolean | undefined;
type Direction = 'improved' | 'degraded' | 'neutral';

interface ComparisonItem {
  field: string;
  value1: string;
  value2: string;
  changed: boolean;
  changeType: Direction;
}

export function FingerprintComparison({
  fingerprint1,
  fingerprint2,
  onClose,
}: FingerprintComparisonProps) {
  const t = useMessages('history', en);
  const { format } = useLocale();
  const percent = new Intl.NumberFormat(format, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const elapsed = (value: number) =>
    interpolate(t.ms, { value: Math.round(value) });
  const groupedComparison = new Map<Label, ComparisonItem[]>();
  const stats = {
    totalFields: 0,
    comparable: 0,
    signalsChanged: 0,
    changedFields: 0,
    improvedFields: 0,
    degradedFields: 0,
  };

  // Compare the readings before formatting them. A measured zero or false
  // remains distinct from a missing observation in either scan.
  function add<V extends Reading>(
    category: Label,
    field: Label,
    first: V,
    second: V,
    display: (value: NonNullable<V>) => string = String,
    direction?: 'lower' | 'higher'
  ) {
    const value1 = first == null ? t.missing : display(first);
    const value2 = second == null ? t.missing : display(second);
    const changed = first !== second;
    let changeType: Direction = 'neutral';
    if (
      changed &&
      direction &&
      typeof first === 'number' &&
      typeof second === 'number'
    ) {
      changeType = (direction === 'lower' ? second < first : second > first)
        ? 'improved'
        : 'degraded';
    }
    const items = groupedComparison.get(category) ?? [];
    items.push({ field: t[field], value1, value2, changed, changeType });
    groupedComparison.set(category, items);
    stats.totalFields++;
    if (category !== 'basic' && field !== 'duration') {
      if (first != null && second != null) stats.comparable++;
      if (changed) stats.signalsChanged++;
    }
    if (changed) stats.changedFields++;
    if (changeType === 'improved') stats.improvedFields++;
    if (changeType === 'degraded') stats.degradedFields++;
  }

  const a = fingerprint1.data;
  const b = fingerprint2.data;
  add('basic', 'id', fingerprint1.fingerprintId, fingerprint2.fingerprintId);
  add(
    'basic',
    'timestamp',
    fingerprint1.timestamp,
    fingerprint2.timestamp,
    (value) => new Date(value).toLocaleString(format)
  );
  add(
    'basic',
    'coverage',
    fingerprint1.confidence,
    fingerprint2.confidence,
    (value) => percent.format(value),
    'higher'
  );
  add(
    'basic',
    'totalDuration',
    fingerprint1.timings.total,
    fingerprint2.timings.total,
    elapsed,
    'lower'
  );
  if (a.canvas || b.canvas) {
    add('canvas', 'hash', a.canvas?.hash, b.canvas?.hash);
    add(
      'canvas',
      'duration',
      fingerprint1.timings.canvas,
      fingerprint2.timings.canvas,
      elapsed,
      'lower'
    );
  }
  if (a.webgl || b.webgl) {
    add('webgl', 'vendor', a.webgl?.vendor, b.webgl?.vendor);
    add('webgl', 'renderer', a.webgl?.renderer, b.webgl?.renderer);
    if (a.webgl?.unmaskedRenderer || b.webgl?.unmaskedRenderer)
      add(
        'webgl',
        'unmaskedRenderer',
        a.webgl?.unmaskedRenderer,
        b.webgl?.unmaskedRenderer
      );
  }
  if (a.navigator || b.navigator) {
    add('browser', 'agent', a.navigator?.userAgent, b.navigator?.userAgent);
    add('browser', 'platform', a.navigator?.platform, b.navigator?.platform);
    add('browser', 'language', a.navigator?.language, b.navigator?.language);
  }
  if (a.languages || b.languages)
    add(
      'browser',
      'languages',
      a.languages?.flat().join(', '),
      b.languages?.flat().join(', ')
    );
  if (a.hardwareConcurrency != null || b.hardwareConcurrency != null)
    add('browser', 'threads', a.hardwareConcurrency, b.hardwareConcurrency);
  if (a.touchSupport || b.touchSupport)
    add(
      'browser',
      'touch',
      a.touchSupport?.maxTouchPoints,
      b.touchSupport?.maxTouchPoints
    );
  if (a.cookiesEnabled != null || b.cookiesEnabled != null)
    add('browser', 'cookies', a.cookiesEnabled, b.cookiesEnabled, (value) =>
      value ? t.enabled : t.disabled
    );
  if (a.screen || b.screen) {
    const resolution = (screen: typeof a.screen) =>
      screen && `${screen.width} × ${screen.height}`;
    add('screen', 'resolution', resolution(a.screen), resolution(b.screen));
    add(
      'screen',
      'ratio',
      a.screen?.devicePixelRatio,
      b.screen?.devicePixelRatio
    );
    add(
      'screen',
      'depth',
      a.screen?.colorDepth,
      b.screen?.colorDepth,
      (value) => interpolate(t.bits, { value })
    );
  }
  if (a.fonts || b.fonts)
    add('fonts', 'fontCount', a.fonts?.count, b.fonts?.count);
  if (a.timezone || b.timezone) {
    add('zone', 'zone', a.timezone?.timezone, b.timezone?.timezone);
    add(
      'zone',
      'offset',
      a.timezone?.timezoneOffset,
      b.timezone?.timezoneOffset
    );
  }
  if (a.audio || b.audio) add('audio', 'hash', a.audio?.hash, b.audio?.hash);
  if (a.lies || b.lies)
    add(
      'consistency',
      'inconsistencies',
      a.lies?.liesCount,
      b.lies?.liesCount,
      String,
      'lower'
    );
  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-primary/20 border-2">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="flex min-w-0 items-center gap-2">
                <ArrowLeftRight className="h-5 w-5" />
                {t.comparison}
              </CardTitle>
              <CardDescription>{t.comparisonIntro}</CardDescription>
              <p className="text-sm font-semibold" role="status">
                {stats.signalsChanged
                  ? interpolate(t.signalCount, { count: stats.signalsChanged })
                  : stats.comparable
                    ? t.sameSignals
                    : t.noSignals}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="max-w-full whitespace-normal"
              onClick={onClose}
            >
              {t.close}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Summary Statistics */}
          <div className="grid gap-4 md:grid-cols-5">
            <div className="bg-muted/50 space-y-1 rounded-lg p-4">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <Hash className="h-4 w-4" />
                <span>{t.fields}</span>
              </div>
              <div className="text-2xl font-bold">{stats.totalFields}</div>
            </div>
            <div className="space-y-1 rounded-lg border border-orange-500/20 bg-orange-500/10 p-4">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                <span>{t.changed}</span>
              </div>
              <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                {stats.changedFields}
              </div>
              <div className="text-muted-foreground text-xs">
                {percent.format(stats.changedFields / stats.totalFields)}
              </div>
            </div>
            <div className="space-y-1 rounded-lg border border-green-500/20 bg-green-500/10 p-4">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span>{t.unchanged}</span>
              </div>
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {stats.totalFields - stats.changedFields}
              </div>
            </div>
            <div className="space-y-1 rounded-lg border border-blue-500/20 bg-blue-500/10 p-4">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <TrendingUp className="h-4 w-4 text-blue-500" />
                <span>{t.improved}</span>
              </div>
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {stats.improvedFields}
              </div>
            </div>
            <div className="space-y-1 rounded-lg border border-red-500/20 bg-red-500/10 p-4">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <TrendingDown className="h-4 w-4 text-red-500" />
                <span>{t.degraded}</span>
              </div>
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {stats.degradedFields}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Comparison */}
      {Array.from(groupedComparison).map(([category, items]) => (
        <Card key={category}>
          <CardHeader>
            <CardTitle className="text-lg">{t[category]}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {items.map((item, index) => (
                <div
                  key={`${item.field}-${index}`}
                  className={`rounded-lg border p-4 ${
                    item.changed
                      ? 'border-orange-500/20 bg-orange-500/5'
                      : 'bg-muted/50 border-muted'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Field Name */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm font-medium">{item.field}</div>
                      {item.changed && (
                        <div className="flex min-w-0 items-center gap-2">
                          {item.changeType === 'improved' && (
                            <div className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400">
                              <TrendingUp className="h-3 w-3" />
                              <span>{t.improved}</span>
                            </div>
                          )}
                          {item.changeType === 'degraded' && (
                            <div className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                              <TrendingDown className="h-3 w-3" />
                              <span>{t.degraded}</span>
                            </div>
                          )}
                          {item.changeType === 'neutral' && (
                            <div className="flex items-center gap-1 text-xs text-orange-600 dark:text-orange-400">
                              <Minus className="h-3 w-3" />
                              <span>{t.changed}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Values */}
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-1">
                        <div className="text-muted-foreground flex items-center gap-2 text-xs">
                          <Calendar className="h-3 w-3" />
                          {t.older}
                        </div>
                        <div dir="auto" className="break-all font-mono text-sm">
                          {item.value1}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-muted-foreground flex items-center gap-2 text-xs">
                          <Calendar className="h-3 w-3" />
                          {t.newer}
                        </div>
                        <div dir="auto" className="break-all font-mono text-sm">
                          {item.value2}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
