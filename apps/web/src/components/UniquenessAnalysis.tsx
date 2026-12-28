'use client';

import React from 'react';
import { LockKeyhole, Shield, Users } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useLocale, useMessages } from '@/lib/i18n';
import { interpolate } from '@/lib/messages';
import {
  getBaselineProgress,
  summarizeBaseline,
  type BaselineResponse,
} from '@/lib/uniqueness-baseline';
import en from '@/messages/en/network.json';
import checker from '@/messages/en/checker.json';
import cards from '@/messages/en/cards.json';

interface UniquenessAnalysisProps {
  baseline: BaselineResponse | null;
}

export function UniquenessAnalysis({ baseline }: UniquenessAnalysisProps) {
  const { format } = useLocale();
  const t = useMessages('network', en).sample;
  const guide = useMessages('checker', checker).guide;
  const names = useMessages('cards', cards).collectors;
  const progress = getBaselineProgress(baseline);
  const total = progress.sampleCount.toLocaleString(format);
  const threshold = progress.threshold.toLocaleString(format);
  const percent = (value: number) =>
    (value / 100).toLocaleString(format, { style: 'percent' });

  if (baseline && progress.warming) {
    return (
      <Card className="border-primary/20 bg-primary/5" aria-live="polite">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 shrink-0" aria-hidden="true" />
            {interpolate(t.warming, { total, threshold })}
          </CardTitle>
          <CardDescription>
            {interpolate(t.threshold, { threshold })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress
            label={t.progress}
            value={progress.sampleCount}
            max={progress.threshold}
          />
          <p className="text-muted-foreground text-sm leading-6">
            {t.warmingDetail}
          </p>
        </CardContent>
      </Card>
    );
  }

  const summary = summarizeBaseline(baseline, names);
  // Empty estimates and estimates rejected by the shared validator describe
  // different outcomes. Retain any valid groups in a partial response.
  const invalid = baseline && (!summary || summary.invalid);
  if (!summary || (!summary.estimates.length && !summary.withheld.length)) {
    return (
      <p role="status" className="text-muted-foreground text-sm">
        {invalid ? t.invalid : t.empty}
      </p>
    );
  }

  const { estimates, withheld } = summary;

  return (
    <div className="space-y-6 [overflow-wrap:anywhere]">
      {invalid && (
        <p role="status" className="text-muted-foreground text-sm">
          {t.invalid}
        </p>
      )}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 shrink-0" aria-hidden="true" />
            {t.title}
          </CardTitle>
          <CardDescription>
            {guide.sample}
            {estimates.length > 0 && ` ${t.meaning}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="text-muted-foreground text-sm">{t.submissions}</div>
            <div className="mt-1 text-2xl font-bold">{total}</div>
          </div>
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="text-muted-foreground text-sm">{t.traits}</div>
            <div className="mt-1 text-2xl font-bold">
              {estimates.length.toLocaleString(format)}
            </div>
          </div>
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="text-muted-foreground text-sm">{t.average}</div>
            <div className="mt-1 text-2xl font-bold">
              {summary.rarityPercent === null
                ? t.withheld
                : percent(summary.rarityPercent)}
            </div>
          </div>
        </CardContent>
      </Card>

      {estimates.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {estimates.map((estimate) => {
            const rarityPercent = Math.round((1 - estimate.rarity) * 100);
            return (
              <Card key={estimate.component}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <CardTitle className="text-base">
                      {names[estimate.component]}
                    </CardTitle>
                    <span className="text-primary text-sm font-bold">
                      {interpolate(t.rarity, {
                        percent: percent(rarityPercent),
                      })}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-sm">
                    {interpolate(t.matches, {
                      matches: estimate.sampleSize.toLocaleString(format),
                      total,
                    })}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      {withheld.length > 0 && (
        <Card className="bg-muted/40">
          <CardContent className="flex items-start gap-3 pt-6">
            <LockKeyhole
              className="text-muted-foreground mt-0.5 h-5 w-5 shrink-0"
              aria-hidden="true"
            />
            <p className="text-muted-foreground text-sm leading-6">
              {interpolate(t.hidden, {
                traits: new Intl.ListFormat(format).format(withheld),
                threshold,
              })}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
