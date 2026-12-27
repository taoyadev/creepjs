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
import {
  getBaselineProgress,
  labelForBaselineComponent,
  summarizeBaseline,
  type BaselineResponse,
} from '@/lib/uniqueness-baseline';

interface UniquenessAnalysisProps {
  baseline: BaselineResponse | null;
}

export function UniquenessAnalysis({ baseline }: UniquenessAnalysisProps) {
  const progress = getBaselineProgress(baseline);

  if (baseline && progress.warming) {
    return (
      <Card className="border-primary/20 bg-primary/5" aria-live="polite">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" aria-hidden="true" />
            Baseline warming up ({progress.sampleCount}/{progress.threshold})
          </CardTitle>
          <CardDescription>
            Rarity estimates need at least {progress.threshold} recorded API
            submissions, including {progress.threshold} matches for each trait
            shown.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress
            label="Anonymous uniqueness baseline sample progress"
            value={progress.sampleCount}
            max={progress.threshold}
          />
          <p className="text-muted-foreground text-sm leading-6">
            You can still inspect this scan and compare it with your local
            history. Neither adds to this sample.
          </p>
        </CardContent>
      </Card>
    );
  }

  const summary = summarizeBaseline(baseline);
  if (!summary || (!summary.estimates.length && !summary.withheld.length)) {
    return (
      <p role="status" className="text-muted-foreground text-sm">
        No comparable traits were returned. Your local report is still
        available.
      </p>
    );
  }

  const { estimates, withheld } = summary;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" aria-hidden="true" />
            API submission sample
          </CardTitle>
          <CardDescription>
            The sample counts all recorded fingerprint API submissions over
            time, including repeat submissions and those missing a trait. One
            person can contribute more than once.
            {estimates.length > 0 && (
              <>
                {' '}
                Rarity is 100% minus the share of submissions matching a trait’s
                group. The average covers only the traits shown below.
              </>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="text-muted-foreground text-sm">API submissions</div>
            <div className="mt-1 text-2xl font-bold">
              {progress.sampleCount}
            </div>
          </div>
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="text-muted-foreground text-sm">
              Comparable traits
            </div>
            <div className="mt-1 text-2xl font-bold">{estimates.length}</div>
          </div>
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="text-muted-foreground text-sm">Average rarity</div>
            <div className="mt-1 text-2xl font-bold">
              {summary.rarityPercent === null
                ? 'Withheld'
                : `${summary.rarityPercent}%`}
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
                  <div className="flex items-center justify-between gap-4">
                    <CardTitle className="text-base">
                      {labelForBaselineComponent(estimate.component)}
                    </CardTitle>
                    <span className="text-primary text-sm font-bold">
                      {rarityPercent}% rare
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-sm">
                    {estimate.sampleSize} matches in {progress.sampleCount} API
                    submissions.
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
              Withheld for {withheld.join(', ')} because each group has fewer
              than {progress.threshold} matches. The exact counts are hidden.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
