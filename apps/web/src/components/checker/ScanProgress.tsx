'use client';

import React from 'react';
import { useLocale, useMessages } from '@/lib/i18n';
import { useProgressLabel } from '@/lib/progress-label';
import en from '@/messages/en/checker.json';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type {
  CollectionProgress,
  FingerprintScanStatus,
} from '@/components/checker/types';

interface ScanProgressProps {
  status: Exclude<FingerprintScanStatus, 'ready'>;
  progress: CollectionProgress;
  error: string | null;
  onRetry: () => void;
}

export function ScanProgress({
  status,
  progress,
  error,
  onRetry,
}: ScanProgressProps) {
  const { progress: t } = useMessages('checker', en);
  const { format } = useLocale();
  const currentCollector = useProgressLabel(progress.currentCollector);
  if (status === 'error') {
    return (
      <Card>
        <CardContent className="space-y-4 py-8 text-center">
          <div role="alert" className="text-destructive font-medium">
            {error ?? t.error}
          </div>
          <Button onClick={onRetry}>{t.retry}</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="space-y-5 py-8">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">{t.title}</h2>
          <p className="text-muted-foreground text-sm">{t.hint}</p>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between gap-4 text-sm">
            <span className="text-muted-foreground">{t.label}</span>
            <span className="font-medium">
              {progress.current.toLocaleString(format)} /{' '}
              {progress.total.toLocaleString(format)}
            </span>
          </div>
          <Progress
            label={t.bar}
            value={progress.current}
            max={progress.total}
            className="h-3"
          />
        </div>

        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="text-muted-foreground text-sm"
        >
          {currentCollector}
        </p>
      </CardContent>
    </Card>
  );
}
